import { isCustomDomainHost } from "@/lib/custom-domain-host";
import { afterEach, expect, it, vi } from "vite-plus/test";
import worker from "../src/server";

const { onRender } = vi.hoisted(() => ({
  onRender: vi.fn<Cloudflare.Env["ASSETS"]["fetch"]>(),
}));
vi.mock("@tanstack/react-start/server-entry", () => ({
  default: { fetch: onRender },
}));
vi.mock("@sentry/cloudflare", () => ({
  withSentry: <T>(...args: [unknown, T]) => args[1],
  logger: { error: vi.fn() },
}));

const assets = vi.fn<Cloudflare.Env["ASSETS"]["fetch"]>();
const server = vi.fn<Cloudflare.Env["ASSETS"]["fetch"]>();
const env = {
  ASSETS: { fetch: assets },
  SERVER: { fetch: server },
  LIVE_VISITORS: { getByName: vi.fn() },
  CF_VERSION_METADATA: { id: "test" },
};
const customOrigin = "https://me.example.com";

afterEach(() => vi.resetAllMocks());

it.each([
  "foundly.cc",
  "staging.foundly.cc",
  "cdn.foundly.cc",
  "localhost",
  "127.0.0.1",
])("does not treat reserved host %s as a customer domain", (hostname) => {
  expect(isCustomDomainHost(hostname)).toBe(false);
});

it("keeps the custom hostname and root path, ignores session headers and blocks indexing", async () => {
  onRender.mockResolvedValueOnce(
    new Response("Read-only profile", {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }),
  );
  const response = await worker.fetch(
    new Request(customOrigin, {
      headers: { Cookie: "session=ignored", Authorization: "Bearer ignored" },
    }),
    env,
  );
  expect(response.status).toBe(200);
  expect(await response.text()).toBe("Read-only profile");
  const request = onRender.mock.calls[0]?.[0];
  expect(request).toBeInstanceOf(Request);
  if (!(request instanceof Request)) throw new TypeError("Expected a request.");
  expect(request.url).toBe(customOrigin + "/");
  expect(request.headers.has("cookie")).toBe(false);
  expect(request.headers.has("authorization")).toBe(false);
  expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
  expect(response.headers.get("Content-Security-Policy")).toBe(
    "base-uri 'none'; object-src 'none'",
  );
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(assets).not.toHaveBeenCalled();
  expect(server).not.toHaveBeenCalled();
});

it("redirects another custom-domain path to its own root without visiting the API", async () => {
  const response = await worker.fetch(
    new Request(customOrigin + "/about"),
    env,
  );
  expect(response.status).toBe(308);
  expect(response.headers.get("Location")).toBe(customOrigin + "/");
  expect(server).not.toHaveBeenCalled();
  expect(onRender).not.toHaveBeenCalled();
});

it("serves custom-domain bundle assets without rendering a profile", async () => {
  assets.mockResolvedValueOnce(new Response("styles"));
  const response = await worker.fetch(
    new Request(customOrigin + "/assets/style.css"),
    env,
  );
  expect(await response.text()).toBe("styles");
  expect(response.headers.has("Content-Security-Policy")).toBe(false);
  expect(onRender).not.toHaveBeenCalled();
});

it("does not allow writes on a custom hostname", async () => {
  const response = await worker.fetch(
    new Request(customOrigin + "/v1/pages/wooky", { method: "PATCH" }),
    env,
  );
  expect(response.status).toBe(405);
  expect(server).not.toHaveBeenCalled();
});

it("forwards the configured Creem webhook unchanged to the API Worker", async () => {
  server.mockResolvedValueOnce(new Response(null, { status: 204 }));
  const request = new Request("https://foundly.cc/api/auth/creem/webhook", {
    method: "POST",
    headers: { "creem-signature": "test-signature" },
    body: "test provider event",
  });

  const response = await worker.fetch(request, env);

  expect(response.status).toBe(204);
  expect(server.mock.calls[0]?.[0]).toBe(request);
  expect(request.bodyUsed).toBe(false);
  expect(assets).not.toHaveBeenCalled();
  expect(onRender).not.toHaveBeenCalled();
});

it("keeps serving Foundly's existing prerendered homepage", async () => {
  assets.mockResolvedValueOnce(
    new Response("Foundly home", {
      headers: {
        "Content-Type": "text/html",
        "Cache-Control": "public, max-age=60",
        "Content-Security-Policy": "frame-ancestors 'self'",
      },
    }),
  );
  const response = await worker.fetch(new Request("https://foundly.cc/"), env);
  expect(await response.text()).toBe("Foundly home");
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=60");
  expect(response.headers.get("Content-Security-Policy")).toBe(
    "frame-ancestors 'self', base-uri 'none'; object-src 'none'",
  );
  expect(onRender).not.toHaveBeenCalled();
});

it("does not change an HTML response forwarded from the API Worker", async () => {
  server.mockResolvedValueOnce(
    new Response("Unavailable", {
      status: 503,
      headers: { "Content-Type": "text/html" },
    }),
  );
  const response = await worker.fetch(
    new Request("https://foundly.cc/v1/health"),
    env,
  );
  expect(response.status).toBe(503);
  expect(response.headers.has("Content-Security-Policy")).toBe(false);
});
