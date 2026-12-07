import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import * as v from "valibot";
import { prepareSentryArtifact } from "./sentry-upload";
const root = resolve(import.meta.dirname, "..");
const wranglerConfig = v.object({
  main: v.string(),
  compatibility_date: v.string(),
  compatibility_flags: v.optional(v.array(v.string())),
  assets: v.optional(v.unknown()),
  no_bundle: v.optional(v.boolean()),
  rules: v.array(
    v.object({
      type: v.string(),
      globs: v.array(v.string()),
      fallthrough: v.optional(v.boolean()),
    }),
  ),
});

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
) {
  run("bun", ["run", "--cwd", `apps/${app}`, "build"]);
  const dist = join(root, "apps", app, "dist");
  const builtPath = join(
    dist,
    app === "web" ? "server" : "foundly_server",
    "wrangler.json",
  );
  const built = v.parse(
    wranglerConfig,
    JSON.parse(readFileSync(builtPath, "utf8")),
  );
  prepareSentryArtifact(
    dist,
    builtPath,
    undefined,
    buildEnv,
    (cmd, args, env) => {
      run(cmd, args, env);
    },
  );
  const cfg = join(dirname(builtPath), "wrangler-preview.json");
  writeFileSync(
    cfg,
    JSON.stringify({
      name: worker,
      main: built["main"],
      compatibility_date: built["compatibility_date"],
      compatibility_flags: [
        ...(built["compatibility_flags"] ?? []),
        "global_fetch_strictly_public",
      ],
      ...(app === "web" ? { assets: built["assets"] } : {}),
      no_bundle: built["no_bundle"],
      // Vite emits Worker modules as separate files; preserve its include rules.
      rules: built.rules,
      find_additional_modules: true,
      upload_source_maps: false,
      ...(app === "server"
        ? { placement: { region: "aws:ap-southeast-1" } }
        : {}),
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
