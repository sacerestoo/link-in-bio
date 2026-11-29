import { API_VERSION } from "@grabbin/shared/api-version";
import { sentryPrivacyOptions } from "@grabbin/shared/observability";
import * as Sentry from "@sentry/cloudflare";
import handler from "@tanstack/react-start/server-entry";

type WorkerEnv = Env & { SENTRY_DSN?: string };

const appWorker = {
  async fetch(request: Request, env: WorkerEnv) {
    const path = new URL(request.url).pathname;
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
    dsn: env.SENTRY_DSN,
    tracesSampleRate: 0.1,
    ...sentryPrivacyOptions,
  }),
  appWorker,
);
