import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as v from "valibot";
import { migrateStaging } from "./migrate-staging.ts";
import { assertNoSourceMaps } from "./sentry-artifacts.ts";
import { prepareSentryArtifact } from "./sentry-upload.ts";
import { verifyActiveVersion } from "./verify-staging-version.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const stagingUrl = "https://staging.foundly.cc";
const hyperdrive = "b645324e7cbe4a9c96e5ffddb23de57d";
const workers = [
  ["live-visitors", "live_visitors", "live-visitors-staging"],
  ["server", "foundly_server", "foundly-server-staging"],
  ["web", "server", "foundly-staging"],
] as const;
const host = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  TMPDIR: process.env.TMPDIR,
  CI: process.env.CI,
};
const cloudflare = {
  ...host,
  CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID,
  CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN,
};

function run(
  command: string,
  args: string[],
  env: NodeJS.ProcessEnv,
  cwd = root,
) {
  const result = spawnSync(command, args, { cwd, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed.`);
}

function settings(
  prefix: string,
  keys: readonly string[],
): Record<string, string> {
  return Object.fromEntries(
    keys.flatMap((key) => {
      const value = process.env[`${prefix}__${key}`];
      return value === undefined || value === "" ? [] : [[key, value]];
    }),
  );
}

type StageApp = (typeof workers)[number][0];

function assertStagingConfig(app: StageApp, name: string, path: string): void {
  const config = v.parse(
    v.object({
      name: v.string(),
      workers_dev: v.literal(false),
      preview_urls: v.literal(false),
      routes: v.optional(
        v.array(
          v.object({
            pattern: v.string(),
            custom_domain: v.optional(v.boolean()),
          }),
        ),
      ),
      hyperdrive: v.optional(v.array(v.object({ id: v.string() }))),
      services: v.optional(
        v.array(v.object({ binding: v.string(), service: v.string() })),
      ),
    }),
    JSON.parse(readFileSync(path, "utf8")),
  );
  const routes = config.routes ?? [];
  if (
    config.name !== name ||
    (app === "web"
      ? routes.length !== 1 ||
        routes[0]?.pattern !== "staging.foundly.cc" ||
        routes[0].custom_domain !== true ||
        config.services?.find((s) => s.binding === "SERVER")?.service !==
          "foundly-server-staging"
      : routes.length > 0) ||
    (app === "server" &&
      (config.hyperdrive?.length !== 1 ||
        config.hyperdrive[0]?.id !== hyperdrive))
  ) {
    throw new Error(`Unsafe generated staging target: ${app}.`);
  }
}

// The bootstrap configured Images URL transformations for this Worker. Omit
// these account settings from version releases; keep the IMAGES binding intact.
function keepExistingImagesSettings(path: string): void {
  const config: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (
    typeof config !== "object" ||
    config === null ||
    !("images" in config) ||
    typeof config.images !== "object" ||
    config.images === null ||
    !("binding" in config.images) ||
    config.images.binding !== "IMAGES"
  ) {
    throw new Error("Staging Web config must retain the IMAGES binding.");
  }
  Reflect.deleteProperty(config.images, "url_transformations");
  writeFileSync(path, JSON.stringify(config));
}

function prepareWorkers(
  temp: string,
  server: Record<string, string>,
  web: Record<string, string>,
): void {
  for (const [app, output, name] of workers) {
    const rootDist = join(root, "apps", app, "dist");
    const path = join(rootDist, output, "wrangler.json");
    const release = process.env.GITHUB_SHA;
    run("bun", ["run", "--cwd", `apps/${app}`, "build"], {
      ...host,
      CLOUDFLARE_ENV: "staging",
      CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
      FOUNDLY_UPLOAD_SENTRY_SOURCEMAPS: "0",
      ...(app === "web"
        ? {
            ...web,
            VITE_SENTRY_ENVIRONMENT: "staging",
            VITE_SENTRY_RELEASE:
              release === undefined
                ? undefined
                : `foundly-web-staging@${release}`,
          }
        : {}),
    });
    assertStagingConfig(app, name, path);
    if (app === "web") keepExistingImagesSettings(path);
    prepareSentryArtifact(rootDist, path, undefined, host, run);
    if (app === "web") {
      appendFileSync(
        join(rootDist, "client", "_headers"),
        "\n/*\n  X-Robots-Tag: noindex, nofollow\n",
      );
      writeFileSync(
        join(rootDist, "client", "robots.txt"),
        "User-agent: *\nDisallow: /\n",
      );
    }
    const args = ["wrangler", "deploy", "--config", path];
    if (app !== "live-visitors") {
      const values =
        app === "web"
          ? web
          : Object.fromEntries(
              Object.entries(server).filter(
                ([key]) =>
                  key !== "BETTER_AUTH_URL" && key !== "R2_BUCKET_NAME",
              ),
            );
      const secretFile = join(temp, `${app}.json`);
      writeFileSync(secretFile, JSON.stringify(values), { mode: 0o600 });
      args.push(
        "--secrets-file",
        secretFile,
        "--var",
        "SENTRY_ENVIRONMENT:staging",
      );
      if (release !== undefined)
        args.push("--var", `SENTRY_RELEASE:foundly-${app}-staging@${release}`);
    }
    const dry = join(temp, app);
    run("bunx", [...args, "--dry-run", "--outdir", dry], host);
    assertNoSourceMaps(dry);
  }
}

async function main(): Promise<void> {
  if (
    process.env.DOPPLER_PROJECT !== "foundly" ||
    process.env.DOPPLER_CONFIG !== "stg"
  ) {
    throw new Error("Staging deployment requires Doppler foundly/stg.");
  }
  const server = settings("SERVER", [
    "BETTER_AUTH_URL",
    "BETTER_AUTH_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "LINE_CLIENT_ID",
    "LINE_CLIENT_SECRET",
    "TWITTER_CLIENT_ID",
    "TWITTER_CLIENT_SECRET",
    "SENTRY_DSN",
    "CREEM_PRO_MONTHLY_PRODUCT_ID",
    "CREEM_PRO_YEARLY_PRODUCT_ID",
    "R2_ACCOUNT_ID",
    "R2_BUCKET_NAME",
  ]);
  if (
    server.BETTER_AUTH_URL !== stagingUrl ||
    (server.BETTER_AUTH_SECRET?.length ?? 0) < 32
  ) {
    throw new Error("Staging Better Auth URL or secret is invalid.");
  }
  const web = settings("WEB", [
    "VITE_SENTRY_DSN",
    "VITE_R2_PUBLIC_URL",
    "VITE_MAPBOX_ACCESS_TOKEN",
    "CREEM_PRO_MONTHLY_PRODUCT_ID",
    "CREEM_PRO_YEARLY_PRODUCT_ID",
  ]);
  const temp = mkdtempSync(join(tmpdir(), "foundly-staging-"));
  try {
    prepareWorkers(temp, server, web);
    if (process.argv[2] === "--check") return;
    await migrateStaging(process.env.ROOT__STAGING_DATABASE_URL);
    const tag = `staging-${crypto.randomUUID()}`;
    for (const [app, output, name] of workers) {
      const path = join(root, "apps", app, "dist", output, "wrangler.json");
      const args = [
        "wrangler",
        "versions",
        "upload",
        "--config",
        path,
        "--tag",
        tag,
      ];
      if (app !== "live-visitors") {
        args.push(
          "--secrets-file",
          join(temp, `${app}.json`),
          "--var",
          "SENTRY_ENVIRONMENT:staging",
        );
        if (process.env.GITHUB_SHA !== undefined)
          args.push(
            "--var",
            `SENTRY_RELEASE:foundly-${app}-staging@${process.env.GITHUB_SHA}`,
          );
      }
      run("bunx", args, cloudflare);
      // The staging custom domain was attached during bootstrap. Keep routing
      // unchanged during releases so CI needs no zone-wide permission.
      run(
        "bunx",
        [
          "wrangler",
          "versions",
          "deploy",
          "--config",
          path,
          "--version-tag",
          tag,
          "--percentage",
          "100",
          "--yes",
        ],
        cloudflare,
      );
      verifyActiveVersion(name, tag, root, cloudflare);
    }
  } finally {
    rmSync(temp, { force: true, recursive: true });
  }
}

await main();
