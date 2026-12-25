import type { Database } from "@foundly/db";
import type { BetterAuthOptions } from "better-auth";
import type { ServerEnv } from "./env";
import { createCoreAuthOptions } from "./core-options";
import { createUserOptions } from "./email";
import { createAccountAfterHook, createDatabaseHooks } from "./hooks";
import { createAuthPlugins } from "./plugins";
import { createSocialProviders } from "./providers";
import { createSubscriptionOptions } from "./subscription";

export const createAuthOptions = (settings: ServerEnv, database: Database) => {
  const subscription = createSubscriptionOptions(settings);

  return {
    ...createCoreAuthOptions(settings, database),
    user: createUserOptions(settings),
    account: {
      encryptOAuthTokens: settings.BETTER_AUTH_ENCRYPT_OAUTH_TOKENS === "true",
      accountLinking: { enabled: true, trustedProviders: ["line"] },
    },
    databaseHooks: createDatabaseHooks(database),
    hooks: {
      ...subscription.authHooks,
      after: createAccountAfterHook(database),
    },
    socialProviders: createSocialProviders(settings),
    disabledPaths: [
      ...subscription.disabledPaths,
      "/delete-user/callback",
      "/revoke-session",
      "/revoke-sessions",
      "/revoke-other-sessions",
      "/list-sessions",
      "/update-session",
    ],
    plugins: createAuthPlugins(settings, subscription.creem),
  } satisfies BetterAuthOptions;
};
