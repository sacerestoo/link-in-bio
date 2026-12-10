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
