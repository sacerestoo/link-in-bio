import type { DatabaseConfig } from "./db-schema.ts";
import { architecture } from "../architecture/project.ts";

export { checkTanStackStartShape } from "./tanstack-start.ts";

export const databaseArchitecture: DatabaseConfig = {
  databaseDirectory: architecture.directories.db,
  schemaDirectory: `${architecture.directories.db}/schema`,
  repositoriesDirectory: `${architecture.directories.db}/repositories`,
  clientFile: `${architecture.directories.db}/client.ts`,
  migrationsDirectory: `${architecture.directories.db}/migrations`,
};

/** Modules holding secrets or database access; never bundled for the client. */
export const serverOnlyModules = [
  `${architecture.directories.subscription}/creem.ts`,
  `${architecture.directories.subscription}/subscription-session.ts`,
  `${architecture.directories.email}/otp.ts`,
  `${architecture.directories.db}/client.ts`,
] as const;
