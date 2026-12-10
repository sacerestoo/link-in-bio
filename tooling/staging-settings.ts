const sandboxKeys = [
  "CREEM_API_KEY",
  "CREEM_WEBHOOK_SECRET",
  "CREEM_TEST_MODE",
];

export function readStagingSettings(
  prefix: "SERVER" | "WEB",
  keys: readonly string[],
  env = process.env,
): Record<string, string> {
  const useSandbox =
    prefix === "SERVER" &&
    env.SERVER__CREEM_TEST_MODE === "true" &&
    env.SERVER__CREEM_API_KEY?.startsWith("creem_test_") === true &&
    Boolean(env.SERVER__CREEM_WEBHOOK_SECRET?.trim());

  return Object.fromEntries(
    (useSandbox ? [...keys, ...sandboxKeys] : keys).flatMap((key) => {
      const value = env[`${prefix}__${key}`];
      return value === undefined || value === "" ? [] : [[key, value]];
    }),
  );
}

export function readStagingServerSettings(env = process.env) {
  return readStagingSettings(
    "SERVER",
    [
      "SCRAPPER_API_TOKEN",
      "BETTER_AUTH_URL",
      "BETTER_AUTH_SECRET",
      "BETTER_AUTH_ENCRYPT_OAUTH_TOKENS",
      "CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID",
      "CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN",
      "GOOGLE_CLIENT_ID",
      "GOOGLE_CLIENT_SECRET",
      "LINE_CLIENT_ID",
      "LINE_CLIENT_SECRET",
      "TWITTER_CLIENT_ID",
      "TWITTER_CLIENT_SECRET",
      "SENTRY_DSN",
      "RESEND_API_KEY",
      "RESEND_FROM_EMAIL",
      "CREEM_PRO_MONTHLY_PRODUCT_ID",
      "CREEM_PRO_YEARLY_PRODUCT_ID",
      "R2_ACCOUNT_ID",
      "R2_ACCESS_KEY_ID",
      "R2_SECRET_ACCESS_KEY",
      "R2_BUCKET_NAME",
    ],
    env,
  );
}
