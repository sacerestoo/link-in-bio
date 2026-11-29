import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as v from "valibot";
import { readDotenvEntries, type EnvEntry } from "../../tooling/dotenv";
import { webEnvSchema } from "./src/lib/env-schema";

export function loadLocalEnv(): void {
  const localEnvPath = fileURLToPath(new URL(".env.local", import.meta.url));
  const devVars = existsSync(localEnvPath)
    ? readDotenvEntries(readFileSync(localEnvPath, "utf8"), localEnvPath)
    : new Map<string, EnvEntry>();
  const result = v.safeParse(
    webEnvSchema,
    Object.fromEntries([...devVars].map(([name, { value }]) => [name, value])),
  );
  if (!result.success) {
    const missingOrInvalid = result.issues.map(
      (issue) => `${v.getDotPath(issue) ?? "(root)"} (${issue.type})`,
    );
    throw new Error(
      `Missing or invalid settings in apps/web/.env.local: ${missingOrInvalid.join(", ")}`,
    );
  }
  for (const [name, { value }] of devVars) process.env[name] ??= value;

  for (const [publicName, settingName] of [
    ["VITE_DOMAIN", "DOMAIN"],
    ["VITE_R2_PUBLIC_URL", "R2_PUBLIC_URL"],
    ["VITE_MAPBOX_ACCESS_TOKEN", "MAPBOX_ACCESS_TOKEN"],
    ["VITE_GA_MEASUREMENT_ID", "GA_MEASUREMENT_ID"],
    ["VITE_SENTRY_DSN", "SENTRY_DSN"],
    ["VITE_CREEM_PRO_MONTHLY_PRODUCT_ID", "CREEM_PRO_MONTHLY_PRODUCT_ID"],
    ["VITE_CREEM_PRO_YEARLY_PRODUCT_ID", "CREEM_PRO_YEARLY_PRODUCT_ID"],
  ] as const) {
    const value = process.env[settingName];
    if (value !== undefined) process.env[publicName] ??= value;
  }
}
