import { createDatabase } from "@foundly/db";
import { sentryPrivacyOptions } from "@foundly/shared/observability";
import * as Sentry from "@sentry/cloudflare";
import { createLogger } from "evlog";
import { readCronEnv } from "./env";
import { runWeeklyJobs } from "./jobs";

declare global {
  interface Env {
    SENTRY_DSN: string;
    SENTRY_ENVIRONMENT?: string;
    SENTRY_RELEASE?: string;
  }
}

export default Sentry.withSentry(
  (env: Env) => ({
    dsn: env.SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT ?? "development",
    release: env.SENTRY_RELEASE,
    tracesSampleRate: 0.1,
    ...sentryPrivacyOptions,
  }),
  {
    async scheduled(controller, env): Promise<void> {
      const settings = readCronEnv(env);
      // CRON_DRY_RUN=true skips the database, e.g. for a local test run.
      const database = settings.CRON_DRY_RUN
        ? undefined
        : createDatabase(env.HYPERDRIVE.connectionString);
      const log = createLogger({
        service: "foundly-cron",
        cron: controller.cron,
        versionId: env.CF_VERSION_METADATA.id,
      });
      try {
        const results = await runWeeklyJobs(database, env.R2_BUCKET, settings);
        if (results.some((result) => !result.ok)) {
          log.set({ results });
          throw new Error("Foundly scheduled jobs completed with failures.");
        }
        log.emit({ ok: true, results });
        Sentry.logger.info("Foundly scheduled jobs completed");
      } catch (error) {
        log.error(error instanceof Error ? error : String(error));
        log.emit({ ok: false });
        Sentry.logger.error("Foundly scheduled jobs failed");
        throw error;
      }
    },
  } satisfies ExportedHandler<Env>,
);
