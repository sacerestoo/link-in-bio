import * as v from "valibot";

export async function verifyApiPreview(
  api: string,
  origin: string,
  proxyToken: string,
): Promise<void> {
  const request = async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set("origin", origin);
    headers.set("x-foundly-preview-token", proxyToken);
    const response = await globalThis.fetch(new URL(path, api), {
      ...init,
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(25_000),
    });
    if (!response.ok)
      throw new Error(`API Preview ${path} returned HTTP ${response.status}`);
    return response;
  };
  const health = await request("/v1/health");
  v.parse(v.object({ ok: v.literal(true) }), await health.json());
  const login = await request("/v1/auth/preview-sign-in", { method: "POST" });
  const cookie = login.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  if (cookie === "")
    throw new Error("The Preview test account did not receive a session");
  const session = await request("/v1/auth/session", { headers: { cookie } });
  v.parse(
    v.object({
      user: v.object({ email: v.literal("preview-test@example.invalid") }),
    }),
    await session.json(),
  );
  await request("/v1/pages/preview-test", { headers: { cookie } });
  process.stdout.write(
    "API Preview health, test login, session and Neon page passed.\n",
  );
}

// A newly named Cloudflare version can briefly serve the prior version or 404.
// Never retry bad credentials or a deterministic application error.
export async function waitForApiPreview(
  api: string,
  origin: string,
  proxyToken: string,
): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await verifyApiPreview(api, origin, proxyToken);
      return;
    } catch (error) {
      if (
        attempt >= 6 ||
        !(error instanceof Error) ||
        !/^API Preview .* returned HTTP (?:404|503)$/u.test(error.message)
      )
        throw error;
      await Bun.sleep(attempt * 2_000);
    }
  }
}
