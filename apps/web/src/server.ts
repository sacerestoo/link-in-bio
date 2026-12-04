import { API_VERSION } from "@grabbin/shared/api-version";
import { sentryPrivacyOptions } from "@grabbin/shared/observability";
import * as Sentry from "@sentry/cloudflare";
import handler from "@tanstack/react-start/server-entry";
import { LIVE_VISITORS_WS_PATH } from "./features/live-visitors/ws-path";

type WorkerEnv = Env & { VITE_SENTRY_DSN?: string };

const appWorker = {
  async fetch(request: Request, env: WorkerEnv) {
    const path = new URL(request.url).pathname;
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
    const headers = new Headers(response.headers);
    headers.set("x-worker-version", env.CF_VERSION_METADATA.id);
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
    tracesSampleRate: 0.1,
    ...sentryPrivacyOptions,
  }),
  appWorker,
);
