import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import * as v from "valibot";
import { stripSourceMaps } from "./sentry-artifacts";
const root = resolve(import.meta.dirname, "..");
const buildEnv: NodeJS.ProcessEnv = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(([key]) =>
      ["PATH", "HOME", "USER", "TMPDIR", "LANG", "CI"].includes(key),
    ),
  ),
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
  FOUNDLY_UPLOAD_SENTRY_SOURCEMAPS: "0",
};

function run(
  command: string,
  args: string[],
  env = buildEnv,
  cwd = root,
  redact: string[] = [],
) {
  const result = spawnSync(command, args, {
    env,
    cwd,
    encoding: "utf8",
    maxBuffer: 12_000_000,
  });
  if (result.status !== 0) {
    const output = (result.stderr + "\n" + result.stdout)
      .split("\n")
      .slice(-35)
      .join("\n");
    const safe = redact
      .reduce(
        (text, value) =>
          value === "" ? text : text.replaceAll(value, "[redacted]"),
        output,
      )
      .replaceAll(/postgres(?:ql)?:\/\/[^\s]+/giu, "[redacted database URL]")
      .replaceAll(/Bearer [a-z0-9_-]+/giu, "Bearer [redacted]");
    process.stderr.write(safe);
    throw new Error(
      `${command} ${args[0] ?? ""} failed (exit ${result.status ?? "unknown"})`,
    );
  }
  return result.stdout;
}

export function deployPreviewWorker(
  app: "web" | "server",
  worker: string,
  scope: object,
  secrets: Record<string, string>,
  temp: string,
  name: string,
  credentials: NodeJS.ProcessEnv,
  artifact: string,
) {
  const parent = join(artifact, app);
  const workerDir = join(parent, app === "web" ? "server" : "foundly_server");
  // Do not consume a PR-controlled Wrangler config or execute its build scripts.
  stripSourceMaps(workerDir);
  if (app === "web") stripSourceMaps(join(parent, "client"));
  const cfg = join(workerDir, "wrangler-preview.json");
  writeFileSync(
    cfg,
    JSON.stringify({
      name: worker,
      main: "index.js",
      compatibility_date: "2026-11-13",
      compatibility_flags: ["nodejs_compat", "global_fetch_strictly_public"],
      ...(app === "web"
        ? {
            assets: {
              directory: "../client",
              binding: "ASSETS",
              not_found_handling: "none",
            },
          }
        : { placement: { region: "aws:ap-southeast-1" } }),
      no_bundle: true,
      rules: [{ type: "ESModule", globs: ["**/*.js", "**/*.mjs"] }],
      find_additional_modules: true,
      upload_source_maps: false,
      previews: scope,
    }),
  );
  const configSecrets = join(temp, `${app}.json`);
  writeFileSync(configSecrets, JSON.stringify(secrets), { mode: 0o600 });
  const output = join(temp, `${app}.output.jsonl`);
  run(
    "bunx",
    [
      "wrangler",
      "preview",
      "--name",
      name,
      "--config",
      cfg,
      "--ignore-base-config",
      "--secrets-file",
      configSecrets,
      "--json",
    ],
    { ...buildEnv, ...credentials, WRANGLER_OUTPUT_FILE_PATH: output },
    root,
    [...Object.values(secrets), credentials["CLOUDFLARE_API_TOKEN"] ?? ""],
  );
  const event = readFileSync(output, "utf8")
    .trim()
    .split("\n")
    .map((line) =>
      v.parse(
        v.object({
          type: v.string(),
          preview_urls: v.optional(v.array(v.string())),
        }),
        JSON.parse(line),
      ),
    )
    .find((line) => line.type === "preview");
  if (event?.preview_urls === undefined || event.preview_urls.length === 0)
    throw new Error(`No active URL for Preview Worker ${worker}`);
  return event.preview_urls;
}
