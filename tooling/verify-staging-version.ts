import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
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

const versionUpload = v.object({
  type: v.literal("version-upload"),
  worker_name: v.string(),
  version_id: v.pipe(v.string(), v.uuid()),
});

export function uploadedVersionId(output: string, name: string): string {
  const uploads = output
    .trim()
    .split("\n")
    .flatMap((line) => {
      const event = v.safeParse(versionUpload, JSON.parse(line));
      return event.success ? [event.output] : [];
    });
  const upload = uploads[0];
  if (uploads.length !== 1 || upload?.worker_name !== name) {
    throw new Error(`Expected one uploaded staging version for ${name}.`);
  }
  return upload.version_id;
}

const deploymentStatus = v.object({
  versions: v.array(
    v.object({ version_id: v.string(), percentage: v.number() }),
  ),
});

export async function waitForActiveVersion(
  name: string,
  expectedVersionId: string,
  onReadStatus: () => unknown,
  onWait: () => Promise<void> = () => setTimeout(2_000),
): Promise<void> {
  // A successful deploy can precede the updated deployments status response.
  for (let attempt = 0; attempt <= 10; attempt++) {
    const { versions } = v.parse(deploymentStatus, onReadStatus());
    const active = versions[0];
    if (
      versions.length === 1 &&
      active?.percentage === 100 &&
      active.version_id === expectedVersionId
    ) {
      return;
    }

    if (attempt < 10) await onWait();
  }
  throw new Error(
    `Live staging version does not match this release: ${name} (expected ${expectedVersionId} at 100%).`,
  );
}

export async function verifyActiveVersion(
  name: string,
  expectedVersionId: string,
  cwd: string,
  env: NodeJS.ProcessEnv,
): Promise<void> {
  await waitForActiveVersion(name, expectedVersionId, () =>
    readWrangler(["deployments", "status", "--name", name], cwd, env),
  );
  process.stdout.write(`Verified active staging version for ${name}.\n`);
}

// The bootstrap configured Images URL transformations for this Worker. Omit
// these account settings from version releases; keep the IMAGES binding intact.
export function keepExistingImagesSettings(path: string): void {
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
