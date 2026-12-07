import { cpSync, mkdirSync } from "node:fs";
import { prepareSentryArtifact } from "./sentry-upload";

const artifact = "preview-artifact";
mkdirSync(artifact, { recursive: true });
for (const [app, worker] of [
  ["server", "foundly_server"],
  ["web", "server"],
]) {
  const dist = `apps/${app}/dist`;
  prepareSentryArtifact(
    dist,
    `${dist}/${worker}/wrangler.json`,
    undefined,
    {},
    () => {
      throw new Error("Preview builds do not upload source maps");
    },
  );
  cpSync(`${dist}/${worker}`, `${artifact}/${app}/${worker}`, {
    recursive: true,
  });
  if (app === "web")
    cpSync(`${dist}/client`, `${artifact}/web/client`, { recursive: true });
}
cpSync("packages/db/src/migrations", `${artifact}/migrations`, {
  recursive: true,
});
