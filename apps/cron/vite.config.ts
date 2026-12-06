import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig(({ mode }) => ({
  build: {
    sourcemap:
      process.env.FOUNDLY_UPLOAD_SENTRY_SOURCEMAPS === "1" ? "hidden" : false,
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
  plugins: mode === "test" ? [] : lazyPlugins(() => [cloudflare()]),
}));
