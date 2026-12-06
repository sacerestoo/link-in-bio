import { API_VERSION } from "@foundly/shared/api-version";
import { sentryPrivacyOptions } from "@foundly/shared/observability";
import * as Sentry from "@sentry/cloudflare";
import type { ServerBindings } from "./env";
import app from "./app";

const worker = {
  fetch: async (
    request: Request,
    env: ServerBindings,
    ctx: Parameters<typeof app.fetch>[2],
  ) => {
    const url = new URL(request.url);
    if (url.pathname === "/api/auth/creem/webhook") {
      url.pathname = `/${API_VERSION}/auth/creem/webhook`;
      return app.fetch(new Request(url, request), env, ctx);
    }
    const response = await app.fetch(request, env, ctx);
    if (response.status >= 500)
      Sentry.logger.error("Foundly API returned a server error");
    return response;
  },
};

export default Sentry.withSentry(
  (env) => ({
    dsn: env.SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT ?? "development",
    release: env.SENTRY_RELEASE,
    tracesSampleRate: 0.1,
    ...sentryPrivacyOptions,
  }),
  worker,
);
