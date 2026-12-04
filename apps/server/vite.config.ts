import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig(({ mode }) => {
  return {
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
        : lazyPlugins(() => [cloudflare({ inspectorPort: 0 })]),
  };
});
