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
import { assertNoSourceMaps } from "./sentry-artifacts.ts";
import {
  bindCronProbe,
  prepareSentryArtifact,
  recordSentryDeployment,
  sentryReleaseName,
  type SentryBuildSettings,
} from "./sentry-upload.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const workers = {
  web: {
    env: "WEB_ENV_PRODUCTION",
    builtConfig: "apps/web/dist/server/wrangler.json",
    secrets: productionSecretKeys.web,
  },
  server: {
    env: "SERVER_ENV_PRODUCTION",
    builtConfig: "apps/server/dist/foundly_server/wrangler.json",
    secrets: productionSecretKeys.server,
  },
  "token-manager": {
    env: "SERVER_ENV_PRODUCTION",
    builtConfig: "apps/token-manager/dist/twitch_token_manager/wrangler.json",
    secrets: productionSecretKeys.tokenManager,
  },
  cron: {
    env: "CRON_ENV_PRODUCTION",
    builtConfig: "apps/cron/dist/foundly_cron/wrangler.json",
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
  delete env.SENTRY_AUTH_TOKEN;
  delete env.SENTRY_PROBE_TOKEN;
  delete env.SENTRY_PROBE_EXPIRES_AT;
  delete env.SENTRY_SERVER_PROJECT;
  delete env.SENTRY_CRON_PROJECT;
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
  uploadSourceMaps: boolean,
): void {
  const buildEnv = buildCheckEnv();
  Object.assign(buildEnv, Object.fromEntries(vars));
  buildEnv.CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV = "false";
  buildEnv.FOUNDLY_UPLOAD_SENTRY_SOURCEMAPS = uploadSourceMaps ? "1" : "0";
  if (worker === "web") {
    buildEnv.VITE_SENTRY_ENVIRONMENT = "production";
    buildEnv.VITE_SENTRY_RELEASE = buildEnv.SENTRY_RELEASE;
  }
  run("bun", ["run", "--cwd", `apps/${worker}`, "build"], buildEnv);
}

function sentryBuildSettings(worker: Worker): SentryBuildSettings | undefined {
  if (worker === "token-manager") return undefined;
  const web = readSettings("web");
  const project =
    worker === "web"
      ? web.SENTRY_WEB_PROJECT
      : worker === "server"
        ? process.env.SENTRY_SERVER_PROJECT
        : process.env.SENTRY_CRON_PROJECT;
  const org = web.SENTRY_WEB_ORG;
  const token = web.SENTRY_AUTH_TOKEN;
  if (
    project === undefined ||
    project === "" ||
    org === undefined ||
    org === "" ||
    token === undefined ||
    token === ""
  ) {
    throw new Error(`Missing Sentry upload settings for ${worker}.`);
  }
  return { SENTRY_ORG: org, SENTRY_PROJECT: project, SENTRY_AUTH_TOKEN: token };
}

function runDryRun(
  worker: Worker,
  varArgs: string[],
  env: NodeJS.ProcessEnv,
  outdir: string,
): void {
  run(
    "bunx",
    [
      "wrangler",
      "deploy",
      "--dry-run",
      "--outdir",
      outdir,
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

function getReleaseSha(): string {
  const result = spawnSync("git", ["rev-parse", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  });
  const sha = result.stdout?.trim() ?? "";
  if (result.status !== 0 || !/^[a-f0-9]{40}$/u.test(sha)) {
    throw new Error("Cannot identify the deployed Git commit.");
  }
  if (process.env.GITHUB_SHA !== undefined && process.env.GITHUB_SHA !== sha) {
    throw new Error(
      "GitHub Actions SHA does not match the deployment checkout.",
    );
  }
  return sha;
}

function deploy(worker: Worker): void {
  const settings = readSettings(worker);
  const sentry = sentryBuildSettings(worker);
  const sha = sentry === undefined ? undefined : getReleaseSha();
  const entries = Object.entries(settings).filter(
    ([key]) =>
      key !== "SENTRY_AUTH_TOKEN" &&
      key !== "SENTRY_WEB_ORG" &&
      key !== "SENTRY_WEB_PROJECT",
  );
  const secretEntries = entries.filter(([key]) =>
    workers[worker].secrets.has(key),
  );
  const probe = process.env.SENTRY_PROBE_TOKEN;
  const probeExpires = process.env.SENTRY_PROBE_EXPIRES_AT;
  if (
    sentry !== undefined &&
    probe !== undefined &&
    probeExpires !== undefined
  ) {
    secretEntries.push(
      ["SENTRY_PROBE_TOKEN", probe],
      ["SENTRY_PROBE_EXPIRES_AT", probeExpires],
    );
  }
  const vars = entries.filter(([key]) => !workers[worker].secrets.has(key));
  const tempDir = mkdtempSync(join(tmpdir(), "foundly-deploy-"));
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
    if (sha !== undefined) {
      vars.push(
        ["SENTRY_ENVIRONMENT", "production"],
        ["SENTRY_RELEASE", sentryReleaseName(worker, sha)],
      );
    }
    const varArgs = vars.flatMap(([key, value]) => [
      "--var",
      `${key}:${value}`,
    ]);

    runBuild(worker, vars, Boolean(sentry));
    if (
      worker === "server" &&
      probe !== undefined &&
      probeExpires !== undefined
    ) {
      bindCronProbe(join(root, workers[worker].builtConfig));
    }
    prepareSentryArtifact(
      join(root, `apps/${worker}/dist`),
      join(root, workers[worker].builtConfig),
      sentry,
      buildCheckEnv(),
      run,
    );
    const dryRunDir = join(tempDir, "dry-run");
    runDryRun(worker, varArgs, buildCheckEnv(), dryRunDir);
    assertNoSourceMaps(dryRunDir);
    deployBuild(worker, varArgs, deployEnv, secretsFile);
    if (sentry !== undefined && sha !== undefined) {
      recordSentryDeployment(worker, sha, sentry, buildCheckEnv(), run);
    }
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
