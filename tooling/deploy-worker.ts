import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  getProductionKeyErrors,
  productionSecretKeys,
  splitServerSettings,
} from "./check-prod-keys.ts";
import { readDotenvEntries } from "./dotenv.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const workers = {
  web: {
    env: "WEB_ENV_PRODUCTION",
    builtConfig: "apps/web/dist/server/wrangler.json",
    secrets: productionSecretKeys.web,
  },
  server: {
    env: "SERVER_ENV_PRODUCTION",
    builtConfig: "apps/server/dist/grabbin_cost_db_lock_api/wrangler.json",
    secrets: productionSecretKeys.server,
  },
  "token-manager": {
    env: "SERVER_ENV_PRODUCTION",
    builtConfig: "apps/token-manager/dist/grabbin_token_manager/wrangler.json",
    secrets: productionSecretKeys.tokenManager,
  },
  cron: {
    env: "CRON_ENV_PRODUCTION",
    builtConfig: "apps/cron/dist/grabbin_cron/wrangler.json",
    secrets: productionSecretKeys.cron,
  },
} as const;

type Worker = keyof typeof workers;

function run(command: string, args: string[], env = process.env): void {
  const result = spawnSync(command, args, {
    cwd: root,
    env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `${command} exited with status ${result.status ?? "unknown"}.`,
    );
  }
}

function workerDeployEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.WEB_ENV_PRODUCTION;
  delete env.SERVER_ENV_PRODUCTION;
  delete env.CRON_ENV_PRODUCTION;
  return env;
}

function buildCheckEnv(): NodeJS.ProcessEnv {
  const env = workerDeployEnv();
  delete env.CLOUDFLARE_API_TOKEN;
  delete env.CLOUDFLARE_ACCOUNT_ID;
  return env;
}

function readSettings(worker: Worker): Record<string, string> {
  const raw = process.env[workers[worker].env];
  if (raw === undefined || raw.trim() === "") {
    throw new Error(`Missing production setting: ${workers[worker].env}`);
  }
  const settings = Object.fromEntries(
    [...readDotenvEntries(raw, workers[worker].env)].map(([key, entry]) => [
      key,
      entry.value,
    ]),
  );
  if (worker === "server" || worker === "token-manager") {
    const split = splitServerSettings(settings);
    return worker === "server" ? split.server : split.tokenManager;
  }
  return settings;
}

function runBuild(
  worker: Worker,
  vars: Array<[string, string]>,
  settings: Record<string, string>,
): void {
  const buildEnv = { ...process.env };
  delete buildEnv.CLOUDFLARE_API_TOKEN;
  delete buildEnv.CLOUDFLARE_ACCOUNT_ID;
  delete buildEnv.WEB_ENV_PRODUCTION;
  delete buildEnv.SERVER_ENV_PRODUCTION;
  delete buildEnv.CRON_ENV_PRODUCTION;
  Object.assign(buildEnv, Object.fromEntries(vars));
  if (worker === "web") {
    buildEnv.VITE_DOMAIN = settings.DOMAIN ?? "";
    buildEnv.VITE_R2_PUBLIC_URL = settings.R2_PUBLIC_URL ?? "";
    buildEnv.VITE_MAPBOX_ACCESS_TOKEN = settings.MAPBOX_ACCESS_TOKEN ?? "";
    buildEnv.VITE_GA_MEASUREMENT_ID = settings.GA_MEASUREMENT_ID ?? "";
    buildEnv.VITE_SENTRY_DSN = settings.SENTRY_DSN ?? "";
    buildEnv.VITE_CREEM_PRO_MONTHLY_PRODUCT_ID =
      settings.CREEM_PRO_MONTHLY_PRODUCT_ID ?? "";
    buildEnv.VITE_CREEM_PRO_YEARLY_PRODUCT_ID =
      settings.CREEM_PRO_YEARLY_PRODUCT_ID ?? "";
  }
  if (worker === "web" && settings.SENTRY_AUTH_TOKEN) {
    buildEnv.SENTRY_AUTH_TOKEN = settings.SENTRY_AUTH_TOKEN;
  }
  run("bun", ["run", "--cwd", `apps/${worker}`, "build"], buildEnv);
}

function runDryRun(
  worker: Worker,
  varArgs: string[],
  env: NodeJS.ProcessEnv,
): void {
  run(
    "bunx",
    [
      "wrangler",
      "deploy",
      "--dry-run",
      "--config",
      workers[worker].builtConfig,
      ...varArgs,
    ],
    env,
  );
}

function deployBuild(
  worker: Worker,
  varArgs: string[],
  env: NodeJS.ProcessEnv,
  secretsFile: string,
): void {
  run(
    "bunx",
    [
      "wrangler",
      "deploy",
      "--config",
      workers[worker].builtConfig,
      ...varArgs,
      "--secrets-file",
      secretsFile,
    ],
    env,
  );
}

function deploy(worker: Worker): void {
  const settings = readSettings(worker);
  const secretEntries = Object.entries(settings).filter(([key]) =>
    workers[worker].secrets.has(key),
  );
  const vars = Object.entries(settings).filter(
    ([key]) => !workers[worker].secrets.has(key),
  );
  const tempDir = mkdtempSync(join(tmpdir(), "grabbin-deploy-"));
  const deployEnv = workerDeployEnv();

  try {
    const secretsFile = join(tempDir, "secrets.json");
    writeFileSync(
      secretsFile,
      JSON.stringify(Object.fromEntries(secretEntries)),
      {
        mode: 0o600,
      },
    );
    const varArgs = vars.flatMap(([key, value]) => [
      "--var",
      `${key}:${value}`,
    ]);

    runBuild(worker, vars, settings);
    runDryRun(worker, varArgs, buildCheckEnv());
    deployBuild(worker, varArgs, deployEnv, secretsFile);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function main(): void {
  const worker = process.argv[2];
  if (
    worker !== "web" &&
    worker !== "server" &&
    worker !== "token-manager" &&
    worker !== "cron"
  ) {
    throw new Error("Choose one Worker: web, server, token-manager or cron.");
  }
  const errors = getProductionKeyErrors(process.env);
  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    process.exitCode = 1;
    return;
  }
  deploy(worker);
}

if (import.meta.main) {
  try {
    main();
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : "Worker deploy failed.",
    );
    process.exitCode = 1;
  }
}
