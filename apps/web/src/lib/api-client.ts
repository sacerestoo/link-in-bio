import type { AppType } from "@foundly/server";
import { DetailedError, hc } from "hono/client";

const typedApiClient = hc<AppType>("");

export type ApiClient = typeof typedApiClient;
export type ApiFetcher = (
  ...args: Parameters<typeof globalThis.fetch>
) => Promise<Response>;

const hcWithType = (...args: Parameters<typeof hc>): ApiClient =>
  hc<AppType>(...args);

const getErrorMessage = (data: unknown, response: Response): string => {
  if (typeof data !== "object" || data === null) {
    return `${response.status} ${response.statusText}`;
  }
  if ("detail" in data && typeof data.detail === "string") return data.detail;
  if ("title" in data && typeof data.title === "string") return data.title;
  if ("message" in data && typeof data.message === "string") {
    return data.message;
  }
  return `${response.status} ${response.statusText}`;
};

const fetchWithHttpErrors = (onFetch: ApiFetcher): typeof globalThis.fetch =>
  Object.assign(
    async (
      input: Parameters<typeof globalThis.fetch>[0],
      init?: Parameters<typeof globalThis.fetch>[1],
    ) => {
      const response = await onFetch(input, init);

      if (!response.ok) {
        const data: unknown = await response
          .clone()
          .json()
          .catch(() => null);

        throw new DetailedError(getErrorMessage(data, response), {
          statusCode: response.status,
          detail: { data, statusText: response.statusText },
        });
      }

      return response;
    },
    { preconnect: globalThis.fetch.preconnect },
  );

export const createApiClient = (
  baseUrl: string,
  onFetch: ApiFetcher = (...args) => globalThis.fetch(...args),
) => hcWithType(baseUrl, { fetch: fetchWithHttpErrors(onFetch) });

export const createServerApiClient = (
  requestHeaders: Pick<Headers, "get">,
  server: Cloudflare.Env["SERVER"],
) => {
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  if (host === null) throw new Error("Missing request host.");

  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");

  const requestOrigin = `${protocol}://${host}`;

  return createApiClient(requestOrigin, (input, init) => {
    const headers = new Headers(init?.headers);
    const cookie = requestHeaders.get("cookie");
    if (cookie !== null) headers.set("cookie", cookie);
    return server.fetch(new Request(input, { ...init, headers }));
  });
};

export const api = createApiClient("");
