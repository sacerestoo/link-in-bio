import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, lazyPlugins } from "vite-plus";
import { loadLocalEnv } from "./env.config";
import { sentryBuildPlugins } from "./sentry.config";

export default defineConfig(({ command, mode }) => {
  if (mode !== "test") loadLocalEnv();

  return {
    server: { host: "localhost", port: 3000, strictPort: true },
    build: { sourcemap: command === "build" },
    envPrefix: "VITE_",
    resolve: {
      alias: [{ find: /^@\//u, replacement: `${import.meta.dirname}/src/` }],
    },
    environments: {
      rsc: { optimizeDeps: { exclude: ["@tanstack/react-query"] } },
      ssr: { optimizeDeps: { exclude: ["@tanstack/react-query"] } },
      client: { optimizeDeps: { exclude: ["@tanstack/react-query"] } },
    },
    test: {
      environment: "happy-dom",
      include: ["**/*.test.ts"],
      exclude: ["node_modules/**", "dist/**", ".wrangler/**"],
      alias: {
        // Unit tests run in Node; the Workers runtime is only needed by dev,
        // build and preview.
        "server-only": realpathSync(
          fileURLToPath(
            new URL("node_modules/server-only/empty.js", import.meta.url),
          ),
        ),
        "cloudflare:workers": fileURLToPath(
          new URL("test-env.ts", import.meta.url),
        ),
      },
    },
    plugins:
      mode === "test"
        ? []
        : lazyPlugins(() => [
            tailwindcss(),
            cloudflare({
              inspectorPort: 0,
              viteEnvironment: { name: "ssr" },
              config: { main: "./src/server.ts" },
            }),
            tanstackStart({ srcDirectory: "src" }),
            react(),
            ...sentryBuildPlugins(command),
          ]),
  };
});
