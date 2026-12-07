import { migrateProduction } from "./migrate-database.ts";

const args = process.argv.slice(2);
const validateOnly = args.length === 1 && args[0] === "--validate-only";
if (args.length > 0 && !validateOnly)
  throw new Error("Unexpected migration arguments.");

if (
  (!validateOnly && process.env.GITHUB_REF !== "refs/heads/main") ||
  process.env.DOPPLER_PROJECT !== "foundly" ||
  process.env.DOPPLER_CONFIG !== "prd"
) {
  throw new Error(
    "Production migration requires main and Doppler foundly/prd.",
  );
}

const hashes = (process.env.FOUNDLY_APPROVED_PRODUCTION_MIGRATION_SHA256 ?? "")
  .trim()
  .split(/\s+/u)
  .filter(Boolean);
if (hashes.some((hash) => !/^[a-f0-9]{64}$/u.test(hash))) {
  throw new Error("Invalid production migration approval hashes.");
}

await migrateProduction(
  process.env.ROOT__PRODUCTION_DATABASE_URL,
  new Set(hashes),
  validateOnly,
);
