import { API_VERSION } from "@foundly/shared/api-version";
import { sentryPrivacyOptions } from "@foundly/shared/observability";
import * as Sentry from "@sentry/cloudflare";
import handler from "@tanstack/react-start/server-entry";
import { LIVE_VISITORS_WS_PATH } from "./features/live-visitors/ws-path";
import { isCustomDomainHost } from "./lib/custom-domain-host";
import { robotsResponse, trailingSlashRedirect } from "./lib/seo";

type WorkerEnv = {
  ASSETS: Pick<Env["ASSETS"], "fetch">;
  SERVER: Pick<Env["SERVER"], "fetch">;
  LIVE_VISITORS: Pick<Env["LIVE_VISITORS"], "getByName">;
  CF_VERSION_METADATA: Pick<Env["CF_VERSION_METADATA"], "id">;
  VITE_SENTRY_DSN?: string;
  SENTRY_ENVIRONMENT?: string;
  SENTRY_RELEASE?: string;
};

const isRead = (request: Request) =>
  request.method === "GET" || request.method === "HEAD";

const isApiRequest = (request: Request, path: string) =>
  path === `/${API_VERSION}` ||
  path.startsWith(`/${API_VERSION}/`) ||
  (path === "/api/auth/creem/webhook" && request.method === "POST");

const serveCustomDomain = async (
  request: Request,
  url: URL,
  env: WorkerEnv,
) => {
  if (!isRead(request))
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD" },
    });
  if (url.pathname === "/robots.txt") return robotsResponse(url);
  if (url.pathname.startsWith("/assets/") || url.pathname === "/favicon.svg")
    return env.ASSETS.fetch(request);
  if (url.pathname !== "/") return Response.redirect(new URL("/", url), 308);

  const headers = new Headers(request.headers);
  headers.delete("cookie");
  headers.delete("authorization");
  const page = await handler.fetch(new Request(request, { headers }));
  const responseHeaders = new Headers(page.headers);
  responseHeaders.set("Cache-Control", "no-store");
  return new Response(page.body, {
    status: page.status,
    headers: responseHeaders,
  });
};

// Only build artifacts may supply inline scripts here. Dynamic pages use the router nonce.
async function authorizeStaticScripts(response: Response, nonce: string) {
  if (response.headers.get("content-type")?.startsWith("text/html") !== true)
    return response;
  const html = await response.text();
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("etag");
  return new Response(
    html.replaceAll(/<script\b[^>]*>/giu, (tag) => {
      const attributes = tag.slice(7, -1);
      const withoutNonce = attributes.replaceAll(
        /\snonce(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/giu,
        "",
      );
      return `<script nonce="${nonce}"${withoutNonce}>`;
    }),
    { status: response.status, headers },
  );
}
const serveFoundly = async (
  request: Request,
  url: URL,
  env: WorkerEnv,
  nonce: string,
) => {
  const path = url.pathname;
  if (path === LIVE_VISITORS_WS_PATH) {
    if (request.headers.get("Upgrade") !== "websocket")
      return new Response("Expected Upgrade: websocket", { status: 426 });
    if (request.headers.get("Origin") !== url.origin)
      return new Response(null, { status: 403 });
    return env.LIVE_VISITORS.getByName("site").fetch(request);
  }
  if (isApiRequest(request, path)) return env.SERVER.fetch(request);

  const redirect = trailingSlashRedirect(url);
  if (redirect !== null) return redirect;
  if (isRead(request) && env.ASSETS !== undefined) {
    const assets = await env.ASSETS.fetch(request);
    if (assets.status !== 404) return authorizeStaticScripts(assets, nonce);
  }
  return handler.fetch(request);
};

const appWorker = {
  async fetch(incoming: Request, env: WorkerEnv) {
    let request = incoming;
    const url = new URL(request.url);
    const nonce = crypto.randomUUID().replaceAll("-", "");
    const custom = isCustomDomainHost(url.hostname);
    if (
      !isApiRequest(request, url.pathname) &&
      url.pathname !== LIVE_VISITORS_WS_PATH
    ) {
      const headers = new Headers(request.headers);
      headers.set("x-foundly-nonce", nonce);
      request = new Request(request, { headers });
    }
    const response = custom
      ? await serveCustomDomain(request, url, env)
      : await serveFoundly(request, url, env, nonce);
    if (response.status === 101) return response;

    if (response.status >= 500)
      Sentry.logger.error("Foundly web returned a server error");
    const headers = new Headers(response.headers);
    if (url.protocol === "https:")
      headers.set(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains",
      );
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    if (
      url.pathname.startsWith(`/${API_VERSION}/auth/`) ||
      request.headers.has("cookie") ||
      request.headers.has("authorization") ||
      headers.has("set-cookie")
    )
      headers.set("Cache-Control", "no-store");
    const contentType = headers.get("Content-Type")?.split(";")[0]?.trim();
    if (
      contentType?.toLowerCase() === "text/html" &&
      !isApiRequest(request, url.pathname)
    ) {
      headers.set("Cache-Control", "no-store");
      headers.append(
        "Content-Security-Policy",
        `base-uri 'none'; object-src 'none'; frame-ancestors 'none'; script-src 'self' 'nonce-${nonce}' https://www.googletagmanager.com; worker-src 'self' blob:`,
      );
    } else
      headers.append(
        "Content-Security-Policy",
        "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; script-src 'none'",
      );
    headers.set("x-worker-version", env.CF_VERSION_METADATA.id);
    if (custom || url.hostname === "staging.foundly.cc")
      headers.set("X-Robots-Tag", "noindex");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};

export default Sentry.withSentry(
  (env: WorkerEnv) => ({
    dsn: env.VITE_SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT ?? "development",
    release: env.SENTRY_RELEASE,
    tracesSampleRate: 0.1,
    ...sentryPrivacyOptions,
  }),
  appWorker,
);
