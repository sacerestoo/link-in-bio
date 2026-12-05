import * as v from "valibot";

const optionalSetting = v.optional(
  v.pipe(
    v.string(),
    v.transform((value) => (value.trim() === "" ? undefined : value)),
  ),
);

export const webEnvSchema = v.object({
  VITE_R2_PUBLIC_URL: optionalSetting,
  VITE_MAPBOX_ACCESS_TOKEN: optionalSetting,
  VITE_SENTRY_DSN: optionalSetting,
  SENTRY_AUTH_TOKEN: optionalSetting,
  SENTRY_WEB_ORG: optionalSetting,
  SENTRY_WEB_PROJECT: optionalSetting,
  CREEM_PRO_MONTHLY_PRODUCT_ID: optionalSetting,
  CREEM_PRO_YEARLY_PRODUCT_ID: optionalSetting,
});

export type WebEnv = v.InferOutput<typeof webEnvSchema>;

export const readWebEnv = (bindings: Readonly<object>): WebEnv =>
  v.parse(webEnvSchema, bindings);
