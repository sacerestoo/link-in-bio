import * as v from "valibot";

const validId = (id: string) =>
  id.length > 0 && id.length <= 64 && !/[^a-zA-Z0-9-]/u.test(id);

const statusResponse = v.object({
  id: v.pipe(v.string(), v.check(validId)),
  hostname: v.string(),
  created_at: v.optional(v.string()),
  status: v.optional(v.string()),
  ssl: v.optional(v.object({ status: v.optional(v.string()) })),
});

const envelope = v.object({
  success: v.boolean(),
  result: v.optional(v.unknown()),
  errors: v.optional(v.array(v.object({ code: v.number() })), []),
});

const sslSettings = {
  method: "http",
  type: "dv",
  settings: { min_tls_version: "1.2" },
};

type CloudflareHostnameOptions = Readonly<{
  zoneId: string;
  apiToken: string;
}>;

export class CloudflareCustomHostnameRejection extends Error {}

const getStatus = (
  result: unknown,
  expected: { id?: string; hostname?: string },
) => {
  const parsed = v.safeParse(statusResponse, result);
  if (!parsed.success) {
    throw new Error("Cloudflare returned an invalid custom hostname.");
  }

  const { id, hostname, status, ssl, created_at: createdAt } = parsed.output;
  if (
    (expected.id !== undefined && id !== expected.id) ||
    (expected.hostname !== undefined &&
      hostname.toLowerCase() !== expected.hostname.toLowerCase())
  ) {
    throw new Error("Cloudflare returned a different custom hostname.");
  }
  return {
    id,
    hostname,
    createdAt,
    status,
    sslStatus: ssl?.status,
    activeAtCloudflare: status === "active" && ssl?.status === "active",
  };
};

const createRequest = (
  { zoneId, apiToken }: CloudflareHostnameOptions,
  onFetch: (url: string, init: RequestInit) => Promise<Response>,
) => {
  if (!validId(zoneId)) {
    throw new Error("Invalid Cloudflare zone ID.");
  }

  const endpoint = `https://api.cloudflare.com/client/v4/zones/${zoneId}/custom_hostnames`;

  return async ({
    method,
    id,
    body,
    query,
  }: Readonly<{
    method: "POST" | "GET" | "PATCH" | "DELETE";
    id?: string;
    body?: object;
    query?: URLSearchParams;
  }>): Promise<unknown> => {
    if (id !== undefined && !validId(id)) {
      throw new Error("Invalid Cloudflare custom hostname ID.");
    }

    let response: Response;
    let payload: unknown;
    const url = new URL(id === undefined ? endpoint : `${endpoint}/${id}`);
    if (query !== undefined) url.search = query.toString();
    try {
      response = await onFetch(url.toString(), {
        method,
        headers: {
          Authorization: `Bearer ${apiToken}`,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: "manual",
        signal: AbortSignal.timeout(10_000),
      });
      payload =
        response.status >= 300 && response.status < 400
          ? undefined
          : await response.json();
    } catch {
      throw new Error("Couldn't read the Cloudflare custom hostname response.");
    }

    if (response.status >= 300 && response.status < 400)
      throw new Error("Cloudflare redirected the custom hostname request.");

    const parsed = v.safeParse(envelope, payload);
    if (!parsed.success) {
      throw new Error(
        "Cloudflare returned an invalid custom hostname response.",
      );
    }

    const { success, errors, result } = parsed.output;
    if (
      method === "DELETE" &&
      response.status === 404 &&
      !success &&
      errors.length === 1 &&
      errors[0]?.code === 1436
    ) {
      return undefined;
    }
    if (!response.ok || !success) {
      if (
        !success &&
        response.status >= 400 &&
        response.status < 500 &&
        response.status !== 408
      )
        throw new CloudflareCustomHostnameRejection(
          `Cloudflare custom hostname request failed (HTTP ${response.status}).`,
        );
      throw new Error(
        `Cloudflare custom hostname request failed (HTTP ${response.status}).`,
      );
    }

    return result;
  };
};

export const createCloudflareCustomHostnames = (
  options: CloudflareHostnameOptions,
  onFetch: (url: string, init: RequestInit) => Promise<Response>,
) => {
  const request = createRequest(options, onFetch);

  return {
    findExact: async (hostname: string) => {
      const result = await request({
        method: "GET",
        query: new URLSearchParams({
          "hostname.exact": hostname,
          per_page: "2",
        }),
      });
      if (!Array.isArray(result) || result.length > 1)
        throw new Error("Cloudflare returned an ambiguous hostname lookup.");
      return result.length === 0
        ? undefined
        : getStatus(result[0], { hostname });
    },
    register: async (hostname: string) =>
      getStatus(
        await request({ method: "POST", body: { hostname, ssl: sslSettings } }),
        { hostname },
      ),
    get: async (id: string) =>
      getStatus(await request({ method: "GET", id }), { id }),
    refresh: async (id: string) =>
      getStatus(
        await request({ method: "PATCH", id, body: { ssl: sslSettings } }),
        { id },
      ),
    remove: async (id: string): Promise<void> => {
      await request({ method: "DELETE", id });
    },
  };
};
