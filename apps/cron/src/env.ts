import * as v from "valibot";

// Settings the cron worker reads. Bindings come from wrangler.jsonc.
export const cronEnvSchema = v.object({
  SENTRY_DSN: v.optional(v.string()),
  CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID: v.optional(
    v.pipe(
      v.string(),
      v.trim(),
      v.transform((value) => value || undefined),
    ),
  ),
  CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN: v.optional(
    v.pipe(
      v.string(),
      v.trim(),
      v.transform((value) => value || undefined),
    ),
  ),
  CRON_DRY_RUN: v.optional(
    v.pipe(
      v.string(),
      v.transform((value) => (value.trim() === "" ? "false" : value)),
      v.picklist(["true", "false"]),
      v.transform((value) => value === "true"),
    ),
    "false",
  ),
});

export type CronEnv = v.InferOutput<typeof cronEnvSchema>;

export const readCronEnv = (bindings: Readonly<object>): CronEnv =>
  v.parse(cronEnvSchema, bindings);
