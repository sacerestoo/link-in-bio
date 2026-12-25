import type { BetterAuthPlugin } from "better-auth";
import { creemPlugin, type CreemKeys } from "@foundly/subscription/creem";
import { createBillingSessionPlugin } from "@foundly/subscription/subscription-session";
import { createAuthMiddleware, freshSessionMiddleware } from "better-auth/api";
import type { ServerEnv } from "./env";
import { createEmailOtpPlugin } from "./email";
import { createLineOAuthPlugins } from "./providers";

const sensitivePaths = new Set([
  "/unlink-account",
  "/link-social",
  "/change-email",
  "/email-otp/change-email",
  "/email-otp/request-email-change",
  "/change-password",
  "/set-password",
]);
const requireRecentLogin = {
  id: "recent-login",
  hooks: {
    before: [
      {
        matcher: (ctx) => sensitivePaths.has(ctx.path ?? ""),
        handler: createAuthMiddleware(
          { use: [freshSessionMiddleware] },
          async () => {},
        ),
      },
    ],
  },
} satisfies BetterAuthPlugin;

export const createAuthPlugins = (
  settings: ServerEnv,
  creem: CreemKeys | undefined,
) => [
  ...(creem === undefined ? [] : [creemPlugin(creem)]),
  requireRecentLogin,
  createEmailOtpPlugin(settings),
  ...createLineOAuthPlugins(settings),
  createBillingSessionPlugin(creem !== undefined),
];
