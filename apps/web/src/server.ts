import { API_VERSION } from "@foundly/shared/api-version";
import { sentryPrivacyOptions } from "@foundly/shared/observability";
import * as Sentry from "@sentry/cloudflare";
import handler from "@tanstack/react-start/server-entry";
import { LIVE_VISITORS_WS_PATH } from "./features/live-visitors/ws-path";
import { hasPreviewAccess } from "./lib/preview-access.server";
import { createWorkerApiFetch } from "./lib/preview-api.server";
import { isPreviewHostname } from "./lib/preview-host";

type WorkerEnv = Env & {
  PREVIEW_API_URL?: string;
  PREVIEW_WEB_ORIGIN?: string;
  PREVIEW_ACCESS_DOMAIN?: string;
  PREVIEW_ACCESS_AUD?: string;
  PREVIEW_PROXY_TOKEN?: string;
  VITE_SENTRY_DSN?: string;
  SENTRY_ENVIRONMENT?: string;
  SENTRY_RELEASE?: string;
};

const appWorker = {
  async fetch(request: Request, env: WorkerEnv) {
    const url = new URL(request.url);
    if (
      (isPreviewHostname(url.hostname) || env.PREVIEW_API_URL !== undefined) &&
      !(await hasPreviewAccess(request, env))
    ) {
      return new Response(null, {
        status: 403,
        headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
      });
    }
    const path = url.pathname;
    if (path === LIVE_VISITORS_WS_PATH) {
      if (env.PREVIEW_API_URL !== undefined)
        return new Response(null, { status: 404 });
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("Expected Upgrade: websocket", { status: 426 });
      }
      return env.LIVE_VISITORS.getByName("site").fetch(request);
    }
    const response =
      path === `/${API_VERSION}` || path.startsWith(`/${API_VERSION}/`)
        ? await createWorkerApiFetch(env)(request)
        : await handler.fetch(request);
    if (response.status >= 500)
      Sentry.logger.error("Foundly web returned a server error");
    const headers = new Headers(response.headers);
    headers.set("x-worker-version", env.CF_VERSION_METADATA.id);
    if (
      url.hostname === "staging.foundly.cc" ||
      isPreviewHostname(url.hostname)
    )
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
