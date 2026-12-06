import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { recordSentryDeployment, sentryReleaseName } from "./sentry-upload.ts";

const productionEndpoint = "https://scrapper-foundly.vercel.app/api/metadata";

async function main(): Promise<void> {
  if (
    process.env.DOPPLER_PROJECT !== "foundly" ||
    process.env.DOPPLER_CONFIG !== "prd"
  ) {
    throw new Error("Scrapper production registration requires foundly/prd.");
  }
  const sha = process.env.GITHUB_SHA;
  const config = process.env.SERVER__SCRAPPER_API_URL;
  const bearer = process.env.SERVER__SCRAPPER_API_TOKEN;
  const authToken = process.env.WEB__SENTRY_AUTH_TOKEN;
  const org = process.env.WEB__SENTRY_WEB_ORG;
  if (
    sha === undefined ||
    bearer === undefined ||
    bearer === "" ||
    authToken === undefined ||
    authToken === "" ||
    org === undefined ||
    org === "" ||
    config !== productionEndpoint
  )
    throw new Error(
      "Missing release settings or unexpected Scrapper production endpoint.",
    );
  const release = sentryReleaseName("scrapper", sha);
  const probe = randomUUID();

  for (let i = 0; i < 35; i++) {
    let response: Response | undefined;
    try {
      response = await globalThis.fetch(productionEndpoint, {
        method: "POST",
        headers: {
          authorization: `Bearer ${bearer}`,
          "x-foundly-probe-id": probe,
        },
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      // The Git-integrated Vercel deployment can still be in progress.
    }
    if (
      response?.status === 204 &&
      response.headers.get("x-foundly-release") === release
    ) {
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
          const result = spawnSync(command, args, { env, stdio: "inherit" });
          if (result.status !== 0)
            throw new Error("Sentry release registration failed.");
        },
      );
      process.stdout.write(
        `Verified deployed Scrapper release ${release}; Sentry probe ${probe}.\n`,
      );
      return;
    }
    if (response?.status === 401 || response?.status === 403) {
      throw new Error("Vercel refused the Scrapper production probe.");
    }
    await Bun.sleep(10_000);
  }
  throw new Error(
    "The exact Scrapper release did not become verifiable on Vercel.",
  );
}

await main();
