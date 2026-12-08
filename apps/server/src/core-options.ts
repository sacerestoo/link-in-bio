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
  emailAndPassword: {
    enabled: settings.SENTRY_ENVIRONMENT === "staging",
    disableSignUp: true,
  },
});
