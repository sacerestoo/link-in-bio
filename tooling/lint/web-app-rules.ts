import { definePlugin } from "vite-plus/lint/plugins";
import { clientDirectivePlacement } from "./web-app/directives.ts";
import { noSuccessFlagEffect } from "./web-app/effects.ts";

export default definePlugin({
  meta: { name: "web-app" },
  rules: {
    "client-directive-placement": clientDirectivePlacement,
    "no-success-flag-effect": noSuccessFlagEffect,
  },
});
