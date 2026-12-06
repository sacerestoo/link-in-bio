export const sentryPrivacyOptions = {
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    mcp: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    stackFrameVariables: false,
  },
};

export const sentryProbePath = "/__foundly-monitoring";

export type SentryProbeBindings = Readonly<{
  SENTRY_PROBE_TOKEN?: string;
  SENTRY_PROBE_EXPIRES_AT?: string;
}>;

export async function sentryProbeId(
  request: Request,
  env: SentryProbeBindings,
): Promise<string | undefined> {
  const token = env.SENTRY_PROBE_TOKEN;
  const expires = Date.parse(env.SENTRY_PROBE_EXPIRES_AT ?? "");
  const sent = request.headers.get("authorization");
  const id = request.headers.get("x-foundly-probe-id");
  if (
    request.method !== "POST" ||
    token === undefined ||
    token.length < 32 ||
    !Number.isFinite(expires) ||
    Date.now() >= expires ||
    sent === null ||
    sent.length > 128 ||
    id === null ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u.test(id)
  )
    return undefined;
  const encode = new TextEncoder();
  const [expected, received] = await Promise.all([
    crypto.subtle.digest("SHA-256", encode.encode(`Bearer ${token}`)),
    crypto.subtle.digest("SHA-256", encode.encode(sent)),
  ]);
  const right = new Uint8Array(received);
  const different = new Uint8Array(expected).reduce(
    (result, byte, index) => result | (byte ^ (right[index] ?? 0)),
    0,
  );
  return different === 0 ? id : undefined;
}

export function sentryProbeResponse(status: 204 | 404): Response {
  return new Response(null, {
    status,
    headers: { "cache-control": "no-store" },
  });
}
