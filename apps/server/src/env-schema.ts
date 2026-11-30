import * as v from "valibot";

const optionalSetting = v.optional(
  v.pipe(
    v.string(),
    v.transform((value) => (value.trim() === "" ? undefined : value)),
  ),
);

export const serverEnvSchema = v.object({
  BETTER_AUTH_URL: v.pipe(v.string(), v.url()),
  BETTER_AUTH_SECRET: v.pipe(v.string(), v.minLength(32)),
  GOOGLE_CLIENT_ID: optionalSetting,
  GOOGLE_CLIENT_SECRET: optionalSetting,
  LINE_CLIENT_ID: optionalSetting,
  LINE_CLIENT_SECRET: optionalSetting,
  TWITTER_CLIENT_ID: optionalSetting,
  TWITTER_CLIENT_SECRET: optionalSetting,
  TWITCH_CLIENT_ID: optionalSetting,
  TWITCH_CLIENT_SECRET: optionalSetting,
  TOKEN_ENCRYPTION_KEY: optionalSetting,
  RESEND_API_KEY: optionalSetting,
  RESEND_FROM_EMAIL: optionalSetting,
  SENTRY_DSN: optionalSetting,
  CREEM_API_KEY: optionalSetting,
  CREEM_WEBHOOK_SECRET: optionalSetting,
  CREEM_PRO_MONTHLY_PRODUCT_ID: optionalSetting,
  CREEM_PRO_YEARLY_PRODUCT_ID: optionalSetting,
  R2_ACCOUNT_ID: optionalSetting,
  R2_ACCESS_KEY_ID: optionalSetting,
  R2_SECRET_ACCESS_KEY: optionalSetting,
  R2_BUCKET_NAME: optionalSetting,
  SCRAPPER_API_URL: v.optional(v.pipe(v.string(), v.url())),
  SCRAPPER_API_TOKEN: optionalSetting,
  CREEM_TEST_MODE: v.optional(
    v.pipe(
      v.string(),
      v.transform((value) => (value.trim() === "" ? "true" : value)),
      v.picklist(["true", "false"]),
      v.transform((value) => value === "true"),
    ),
    "true",
  ),
});
