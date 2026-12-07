import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";
import { localWorkerVars } from "../../tooling/doppler-env.ts";

export default defineConfig(({ command, mode }) => {
  return {
    envDir: mode === "development" ? false : undefined,
    build: {
      sourcemap:
        process.env.FOUNDLY_UPLOAD_SENTRY_SOURCEMAPS === "1" ? "hidden" : false,
    },
    server: {
      host: "localhost",
      port: 3001,
      strictPort: true,
      allowedHosts: ["ungalled-predramatic-kiesha.ngrok-free.dev"],
    },
    test: {
      include: ["**/*.test.ts"],
      exclude: ["node_modules/**", "dist/**", ".wrangler/**"],
    },
    plugins:
      mode === "test"
        ? []
        : lazyPlugins(() => [
            cloudflare({
              inspectorPort: 0,
              config: { vars: localWorkerVars(process.env, command, mode) },
            }),
          ]),
  };
});
