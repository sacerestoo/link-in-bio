import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig(({ mode }) => ({
  test: {
    include: ["src/**/*.test.ts"],
  },
  plugins: mode === "test" ? [] : lazyPlugins(() => [cloudflare()]),
}));
