import { spawnSync } from "node:child_process";
import * as v from "valibot";

function readWrangler(
  args: string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
): unknown {
  const result = spawnSync("bunx", ["wrangler", ...args, "--json"], {
    cwd,
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  if (result.status !== 0)
    throw new Error("Failed to read staging deployment.");
  return JSON.parse(result.stdout);
}

export function verifyActiveVersion(
  name: string,
  tag: string,
  cwd: string,
  env: NodeJS.ProcessEnv,
): void {
  const deployment = v.parse(
    v.object({
      versions: v.array(
        v.object({ version_id: v.string(), percentage: v.number() }),
      ),
    }),
    readWrangler(["deployments", "status", "--name", name], cwd, env),
  );
  const active = deployment.versions[0];
  if (deployment.versions.length !== 1 || active?.percentage !== 100) {
    throw new Error(`Expected one live staging version: ${name}.`);
  }
  const version = v.parse(
    v.object({ annotations: v.object({ "workers/tag": v.string() }) }),
    readWrangler(
      ["versions", "view", active.version_id, "--name", name],
      cwd,
      env,
    ),
  );
  if (version.annotations["workers/tag"] !== tag) {
    throw new Error(
      `Live staging version does not match this release: ${name}.`,
    );
  }
  process.stdout.write(`Verified active staging version for ${name}.\n`);
}
