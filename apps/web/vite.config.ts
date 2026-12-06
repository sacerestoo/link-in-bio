import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";
import { sentryBuildPlugins } from "./sentry.config";
import { blogPrerenderPaths } from "./src/features/blog/blog-posts";

export default defineConfig(({ command, mode }) => {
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
            tanstackStart({
              srcDirectory: "src",
              prerender: {
                enabled: true,
                autoStaticPathsDiscovery: false,
                crawlLinks: false,
              },
              pages: [
                { path: "/", prerender: { enabled: true } },
                { path: "/terms", prerender: { enabled: true } },
                { path: "/privacy", prerender: { enabled: true } },
                { path: "/changelog", prerender: { enabled: true } },
                ...blogPrerenderPaths.map((path) => ({
                  path,
                  prerender: { enabled: true },
                })),
              ],
            }),
            react(),
            ...sentryBuildPlugins(command),
          ]),
  };
});
