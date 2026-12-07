import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";
import { localWorkerVars } from "../../tooling/doppler-env.ts";

export default defineConfig(({ command, mode }) => ({
  envDir: mode === "development" ? false : undefined,
  build: {
    sourcemap:
      process.env.FOUNDLY_UPLOAD_SENTRY_SOURCEMAPS === "1" ? "hidden" : false,
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
  plugins:
    mode === "test"
      ? []
      : lazyPlugins(() => [
          cloudflare({
            config: { vars: localWorkerVars(process.env, command, mode) },
          }),
        ]),
}));
