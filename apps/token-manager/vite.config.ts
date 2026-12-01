import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";
import { loadLocalEnv } from "./env.config";

export default defineConfig(({ command, mode }) => {
  if (command === "serve" && mode !== "test") loadLocalEnv();

  return {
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
        : lazyPlugins(() => [cloudflare({ inspectorPort: 0 })]),
  };
});
