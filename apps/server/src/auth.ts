import { createDatabase } from "@foundly/db";
import { betterAuth } from "better-auth";
import {
  getDatabaseConnection,
  readServerEnv,
  type ServerBindings,
} from "./env";
import { createAuthOptions } from "./options";

export const getAuth = (bindings: Readonly<ServerBindings>) => {
  const settings = readServerEnv(bindings);
  const database = createDatabase(getDatabaseConnection(bindings));
  return betterAuth(createAuthOptions(settings, database));
};

export type Auth = ReturnType<typeof getAuth>;
