import { readFileSync } from "node:fs";
import * as v from "valibot";
import { cronEnvSchema } from "../apps/cron/src/env.ts";
import { serverEnvSchema } from "../apps/server/src/env-schema.ts";
import { tokenManagerEnvSchema } from "../apps/token-manager/src/env.ts";
import { webEnvSchema } from "../apps/web/src/lib/env.ts";
import { readDotenvEntries } from "./dotenv.ts";

const root = new URL("../", import.meta.url);
const tokenManagerSettingNames = new Set(
  Object.keys(tokenManagerEnvSchema.entries),
);
const workerSettings = [
  {
    target: "web",
    name: "web",
    input: "WEB_ENV_PRODUCTION",
    example: "apps/web/.env.example",
    schema: webEnvSchema,
  },
  {
    target: "cron",
    name: "cron",
    input: "CRON_ENV_PRODUCTION",
    example: "apps/cron/.env.example",
    schema: cronEnvSchema,
  },
  {
    target: "server",
    name: "server",
    input: "SERVER_ENV_PRODUCTION",
    example: "apps/server/.env.example",
    schema: serverEnvSchema,
  },
  {
    target: "token-manager",
    name: "token manager",
    input: "SERVER_ENV_PRODUCTION",
    example: "apps/token-manager/.env.example",
    schema: tokenManagerEnvSchema,
  },
] as const;

export const productionSecretKeys = {
  web: new Set(["SENTRY_AUTH_TOKEN"]),
  cron: new Set(["SENTRY_DSN"]),
  server: new Set([
    "BETTER_AUTH_SECRET",
    "SCRAPPER_API_TOKEN",
    "GOOGLE_CLIENT_SECRET",
    "LINE_CLIENT_SECRET",
    "TWITTER_CLIENT_SECRET",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "RESEND_API_KEY",
    "SENTRY_DSN",
    "CREEM_API_KEY",
    "CREEM_WEBHOOK_SECRET",
  ]),
  tokenManager: new Set(["TWITCH_CLIENT_SECRET", "TOKEN_ENCRYPTION_KEY"]),
} as const;

type ProductionWorker = "web" | "cron" | "server" | "token-manager";

const deployKeys = ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"] as const;

function parseSettings(raw: string, input: string): Record<string, string> {
  return Object.fromEntries(
    [...readDotenvEntries(raw, input)].map(([key, entry]) => [
      key,
      entry.value,
    ]),
  );
}

export function splitServerSettings(settings: Record<string, string>): {
  server: Record<string, string>;
  tokenManager: Record<string, string>;
} {
  const server: Record<string, string> = {};
  const tokenManager: Record<string, string> = {};
  for (const [key, value] of Object.entries(settings)) {
    (tokenManagerSettingNames.has(key) ? tokenManager : server)[key] = value;
  }
  return { server, tokenManager };
}

function validateDeployKeys(
  bindings: Readonly<Record<string, string | undefined>>,
): string[] {
  const errors = deployKeys.flatMap((key) => {
    const value = bindings[key];
    return value === undefined || value.trim() === ""
      ? [`Missing production setting: ${key}`]
      : [];
  });
  const accountId = bindings.CLOUDFLARE_ACCOUNT_ID;
  if (
    accountId !== undefined &&
    accountId.trim() !== "" &&
    !/^[\da-f]{32}$/iu.test(accountId.trim())
  ) {
    errors.push("CLOUDFLARE_ACCOUNT_ID must be a 32-character hex ID.");
  }
  return errors;
}

function getExampleNames(path: string): Set<string> {
  const source = readFileSync(new URL(path, root), "utf8");
  return new Set(readDotenvEntries(source, path).keys());
}

function validateSettingNames(
  settings: Record<string, unknown>,
  input: string,
  expectedNames: ReadonlySet<string>,
): string[] {
  const errors: string[] = [];
  for (const key of expectedNames) {
    if (!Object.hasOwn(settings, key)) {
      errors.push(`${input} is missing setting: ${key}`);
    }
  }
  for (const key of Object.keys(settings)) {
    if (!expectedNames.has(key)) {
      errors.push(`${input} has an undeclared setting: ${key}`);
    }
    const value = settings[key];
    if (typeof value !== "string" || value.trim() === "") {
      errors.push(`${input} has an empty or non-text value for: ${key}`);
    }
  }
  return errors;
}

function validateWorkerSettings(
  worker: (typeof workerSettings)[number],
  raw: string | undefined,
): string[] {
  if (raw === undefined || raw.trim() === "") {
    return [`Missing production setting: ${worker.input}`];
  }

  let settings: Record<string, string>;
  try {
    settings = parseSettings(raw, worker.input);
  } catch (error) {
    return [`${worker.input} is invalid dotenv: ${errorMessage(error)}`];
  }

  if (worker.name === "server" || worker.name === "token manager") {
    const split = splitServerSettings(settings);
    settings = worker.name === "server" ? split.server : split.tokenManager;
  }

  const errors = validateSettingNames(
    settings,
    worker.input,
    getExampleNames(worker.example),
  );
  const result = v.safeParse(worker.schema, settings);
  if (!result.success) {
    for (const issue of result.issues) {
      const key = v.getDotPath(issue) ?? "(root)";
      errors.push(
        `${worker.input} has an invalid setting: ${key} (${issue.type})`,
      );
    }
  }
  return errors;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "check the file format.";
}

export function getProductionKeyErrors(
  bindings: Readonly<Record<string, string | undefined>>,
  worker?: ProductionWorker,
): string[] {
  const errors = [
    ...validateDeployKeys(bindings),
    ...workerSettings
      .filter((settings) => worker === undefined || settings.target === worker)
      .flatMap((settings) =>
        validateWorkerSettings(settings, bindings[settings.input]),
      ),
  ];
  return [...new Set(errors)];
}

if (import.meta.main) {
  const worker = process.argv[2];
  if (
    worker !== undefined &&
    worker !== "all" &&
    worker !== "web" &&
    worker !== "cron" &&
    worker !== "server" &&
    worker !== "token-manager"
  ) {
    console.error("Choose one Worker: web, server, token-manager or cron.");
    process.exitCode = 1;
  } else {
    const errors = getProductionKeyErrors(
      process.env,
      worker === undefined || worker === "all" ? undefined : worker,
    );
    for (const error of errors) console.error(error);
    if (errors.length > 0) process.exitCode = 1;
  }
}
