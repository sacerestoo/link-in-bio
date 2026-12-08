import { spawnSync } from "node:child_process";
import { recordSentryDeployment, sentryReleaseName } from "./sentry-upload.ts";

const repository = "sacerestoo/link-in-bio";

function main(): void {
  if (
    process.env.DOPPLER_PROJECT !== "foundly" ||
    process.env.DOPPLER_CONFIG !== "prd"
  ) {
    throw new Error("Scrapper production registration requires foundly/prd.");
  }
  const sha = process.env.GITHUB_SHA;
  const authToken = process.env.WEB__SENTRY_AUTH_TOKEN;
  const org = process.env.WEB__SENTRY_WEB_ORG;
  if (
    sha === undefined ||
    !/^[0-9a-f]{40}$/u.test(sha) ||
    authToken === undefined ||
    authToken === "" ||
    org === undefined ||
    org === "" ||
    process.env.GITHUB_REF !== "refs/heads/main" ||
    process.env.GITHUB_REPOSITORY !== repository
  ) {
    throw new Error("Missing Scrapper release settings or unexpected Git ref.");
  }
  const release = sentryReleaseName("scrapper", sha);
  const hostEnv = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    TMPDIR: process.env.TMPDIR,
  };

  recordSentryDeployment(
    "scrapper",
    sha,
    {
      SENTRY_AUTH_TOKEN: authToken,
      SENTRY_ORG: org,
      SENTRY_PROJECT: "foundly-scrapper",
    },
    hostEnv,
    (command, args, env) => {
      const commandResult = spawnSync(command, args, {
        env,
        stdio: "inherit",
      });
      if (commandResult.status !== 0)
        throw new Error("Sentry release registration failed.");
    },
  );
  process.stdout.write(`Registered Scrapper release ${release} in Sentry.\n`);
}

main();
