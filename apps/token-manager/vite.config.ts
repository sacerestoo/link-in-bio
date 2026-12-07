import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";
import { localWorkerVars } from "../../tooling/doppler-env.ts";

export default defineConfig(({ command, mode }) => {
  return {
    envDir: mode === "development" ? false : undefined,
    server: {
      host: "localhost",
      port: 3003,
      strictPort: true,
    },
    test: {
      include: ["src/**/*.test.ts"],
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
