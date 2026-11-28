import type { PluginOption } from "vite";
import { sentryVitePlugin } from "@sentry/vite-plugin";

export function sentryBuildPlugins(command: string): PluginOption[] {
  const authToken = process.env.SENTRY_AUTH_TOKEN;
  const org = process.env.SENTRY_WEB_ORG;
  const project = process.env.SENTRY_WEB_PROJECT;

  if (
    command !== "build" ||
    authToken === undefined ||
    authToken === "" ||
    org === undefined ||
    org === "" ||
    project === undefined ||
    project === ""
  ) {
    return [];
  }

  return [
    sentryVitePlugin({
      authToken,
      org,
      project,
      sourcemaps: { deleteSourcemapsAfterUpload: true },
    }),
  ];
}
