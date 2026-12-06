import { spawnSync } from "node:child_process";
import { recordSentryDeployment, sentryReleaseName } from "./sentry-upload.ts";

const repository = "sacerestoo/link-in-bio";
const vercelProject =
  /^https:\/\/vercel\.com\/kinmongsang\/scrapper\/[a-zA-Z0-9]+$/u;

async function main(): Promise<void> {
  if (
    process.env.DOPPLER_PROJECT !== "foundly" ||
    process.env.DOPPLER_CONFIG !== "prd"
  ) {
    throw new Error("Scrapper production registration requires foundly/prd.");
  }
  const sha = process.env.GITHUB_SHA;
  const githubToken = process.env.GH_TOKEN;
  const authToken = process.env.WEB__SENTRY_AUTH_TOKEN;
  const org = process.env.WEB__SENTRY_WEB_ORG;
  if (
    sha === undefined ||
    sha === "" ||
    githubToken === undefined ||
    githubToken === "" ||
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

  for (let attempt = 0; attempt < 35; attempt++) {
    // Vercel's Git integration posts status for the exact commit being released.
    const result = spawnSync(
      "gh",
      [
        "api",
        `repos/${repository}/commits/${sha}/statuses`,
        "--jq",
        '[.[] | select(.context == "Vercel" and .creator.login == "vercel[bot]")][0] | [.state, .target_url] | @tsv',
      ],
      {
        env: { ...hostEnv, GH_TOKEN: githubToken },
        encoding: "utf8",
        timeout: 15000,
      },
    );
    if (result.status === 0) {
      const [state, url = ""] = result.stdout.trim().split("\t");
      if (vercelProject.test(url)) {
        if (state === "failure" || state === "error") {
          throw new Error(
            "Vercel reported that the Scrapper deployment failed.",
          );
        }
        if (state === "success") {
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
          process.stdout.write(
            `Verified Scrapper release ${release} via Vercel.\n`,
          );
          return;
        }
      }
    }
    if (attempt < 34) await Bun.sleep(10000);
  }
  throw new Error(
    "Vercel did not report success for the exact Scrapper commit.",
  );
}

await main();
