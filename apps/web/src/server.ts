import { API_VERSION } from "@foundly/shared/api-version";
import { sentryPrivacyOptions } from "@foundly/shared/observability";
import * as Sentry from "@sentry/cloudflare";
import handler from "@tanstack/react-start/server-entry";
import { LIVE_VISITORS_WS_PATH } from "./features/live-visitors/ws-path";
import { robotsResponse, sitemapResponse } from "./lib/seo";

type WorkerEnv = Env & {
  VITE_SENTRY_DSN?: string;
  SENTRY_ENVIRONMENT?: string;
  SENTRY_RELEASE?: string;
};

const appWorker = {
  async fetch(request: Request, env: WorkerEnv) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (request.method === "GET" || request.method === "HEAD") {
      if (path === "/robots.txt") return robotsResponse(url);
      if (path === "/sitemap.xml") return sitemapResponse(url, env.SERVER);
    }
    if (path === LIVE_VISITORS_WS_PATH) {
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("Expected Upgrade: websocket", { status: 426 });
      }
      return env.LIVE_VISITORS.getByName("site").fetch(request);
    }
    const response =
      path === `/${API_VERSION}` || path.startsWith(`/${API_VERSION}/`)
        ? await env.SERVER.fetch(request)
        : await handler.fetch(request);
    if (response.status >= 500)
      Sentry.logger.error("Foundly web returned a server error");
    const headers = new Headers(response.headers);
    headers.set("x-worker-version", env.CF_VERSION_METADATA.id);
    if (url.hostname === "staging.foundly.cc")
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
