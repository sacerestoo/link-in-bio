import { schema, type Database } from "@foundly/db";
import { API_VERSION } from "@foundly/shared/api-version";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { ServerEnv } from "./env";

export const createCoreAuthOptions = (
  settings: ServerEnv,
  database: Database,
) => ({
  baseURL: settings.BETTER_AUTH_URL,
  basePath: `/${API_VERSION}/auth`,
  secret: settings.BETTER_AUTH_SECRET,
  database: drizzleAdapter(database, { provider: "pg", schema }),
  advanced: settings.BETTER_AUTH_URL.startsWith("https:")
    ? {
        // Better Auth otherwise prepends __Secure- before the required __Host- name.
        useSecureCookies: false,
        cookiePrefix: "__Host-better-auth",
        defaultCookieAttributes: { secure: true, path: "/" },
      }
    : {},
  session: {
    expiresIn: 7 * 86400,
    disableSessionRefresh: true,
    freshAge: 300,
  },
  emailAndPassword: {
    enabled: settings.SENTRY_ENVIRONMENT === "staging",
    disableSignUp: true,
  },
});
