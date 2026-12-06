import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { stripSourceMaps } from "./sentry-artifacts.ts";

export type SentryBuildSettings = Record<
  "SENTRY_ORG" | "SENTRY_PROJECT" | "SENTRY_AUTH_TOKEN",
  string
>;

const sentryCli = ["--yes", "--package", "@sentry/cli@2.58.2", "sentry-cli"];

function removeLocalSettings(directory: string): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) removeLocalSettings(path);
    else if (/^\.(?:dev\.vars|env)(?:\.|$)/u.test(entry.name)) rmSync(path);
  }
}

export function prepareSentryArtifact(
  distPath: string,
  configPath: string,
  sentry: SentryBuildSettings | undefined,
  env: NodeJS.ProcessEnv,
  onRun: (command: string, args: string[], env: NodeJS.ProcessEnv) => void,
): void {
  const dist = resolve(distPath);
  const workerDir = resolve(dirname(configPath));
  const config: unknown = JSON.parse(readFileSync(configPath, "utf8"));
  if (
    config === null ||
    typeof config !== "object" ||
    !("upload_source_maps" in config) ||
    config.upload_source_maps !== false ||
    !("no_bundle" in config) ||
    config.no_bundle !== true
  ) {
    throw new Error(
      "Worker bundle must disable Cloudflare source-map upload and rebundling.",
    );
  }
  const dirs = [workerDir];
  if ("assets" in config && config.assets !== undefined) {
    const assets = config.assets;
    if (
      assets === null ||
      typeof assets !== "object" ||
      !("directory" in assets) ||
      typeof assets.directory !== "string"
    )
      throw new Error("Invalid asset directory.");
    const assetDir = resolve(workerDir, assets.directory);
    const inside = relative(dist, assetDir);
    if (inside === "" || inside === ".." || inside.startsWith(`..${sep}`)) {
      throw new Error(
        "Asset directory is outside the expected worker dist tree.",
      );
    }
    dirs.push(assetDir);
  }
  try {
    for (const dir of dirs) removeLocalSettings(dir);
    if (sentry) {
      const uploadEnv = { ...env, ...sentry };
      onRun("npx", [...sentryCli, "sourcemaps", "inject", ...dirs], env);
      onRun(
        "npx",
        [...sentryCli, "sourcemaps", "upload", "--wait", ...dirs],
        uploadEnv,
      );
    }
  } finally {
    for (const dir of dirs) stripSourceMaps(dir);
  }
}

const foundlyRepo = "sacerestoo/link-in-bio";

export function sentryReleaseName(app: string, sha: string): string {
  if (!/^[a-z][a-z-]+$/u.test(app) || !/^[a-f0-9]{40}$/u.test(sha)) {
    throw new Error(
      "Sentry release requires an app and a full Git commit SHA.",
    );
  }
  return `foundly-${app}@${sha}`;
}

export function recordSentryDeployment(
  app: string,
  sha: string,
  settings: SentryBuildSettings,
  env: NodeJS.ProcessEnv,
  onRun: (command: string, args: string[], env: NodeJS.ProcessEnv) => void,
): void {
  const release = sentryReleaseName(app, sha);
  const url = `https://github.com/${foundlyRepo}/commit/${sha}`;
  const childEnv = { ...env, ...settings };
  onRun(
    "npx",
    [...sentryCli, "releases", "new", "--url", url, release],
    childEnv,
  );
  onRun(
    "npx",
    [
      ...sentryCli,
      "releases",
      "set-commits",
      release,
      "--commit",
      `${foundlyRepo}@${sha}`,
    ],
    childEnv,
  );
  onRun("npx", [...sentryCli, "releases", "finalize", release], childEnv);
  onRun(
    "npx",
    [
      ...sentryCli,
      "deploys",
      "new",
      "--release",
      release,
      "--env",
      "production",
    ],
    childEnv,
  );
}

export function bindCronProbe(configPath: string): void {
  const config: unknown = JSON.parse(readFileSync(configPath, "utf8"));
  if (config === null || typeof config !== "object") {
    throw new TypeError("Cannot configure private Cron probe.");
  }
  const services: unknown = "services" in config ? config.services : [];
  if (!Array.isArray(services))
    throw new TypeError("Invalid compiled service bindings.");
  const priorServices: unknown[] = services;
  writeFileSync(
    configPath,
    JSON.stringify({
      ...config,
      services: [
        ...priorServices,
        { binding: "CRON_MONITORING", service: "foundly-cron" },
      ],
    }),
  );
}
