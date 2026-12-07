import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as v from "valibot";

const root = fileURLToPath(
  new URL("../packages/db/src/migrations/", import.meta.url),
);
const journalSchema = v.object({
  entries: v.array(v.object({ when: v.number(), tag: v.string() })),
});
const appliedSchema = v.array(
  v.object({ created_at: v.string(), hash: v.string() }),
);
const stageHost = "ep-quiet-heart-aoul2zq0.c-2.ap-southeast-1.aws.neon.tech";
const stageRole = "foundly_staging_ddl";

const productionHost =
  "ep-blue-mountain-aocqh4wr.c-2.ap-southeast-1.aws.neon.tech";
const productionRole = "foundly_production_ddl";

type Target = "staging" | "production" | "preview";

function migrationConnection(
  raw: string | undefined,
  target: Exclude<Target, "preview">,
): string {
  const hostname = target === "staging" ? stageHost : productionHost;
  const username = target === "staging" ? stageRole : productionRole;
  if (raw === undefined)
    throw new Error("Dedicated migration database connection missing.");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid migration database connection.");
  }
  if (
    url.protocol !== "postgresql:" ||
    url.hostname !== hostname ||
    url.username !== username ||
    url.pathname !== "/neondb" ||
    (url.port !== "" && url.port !== "5432")
  ) {
    throw new Error(
      `Only the dedicated Neon ${target} migration role is allowed.`,
    );
  }
  url.search = "?sslmode=verify-full";
  return url.toString();
}

export function stagingConnection(raw: string | undefined): string {
  return migrationConnection(raw, "staging");
}

export function productionConnection(raw: string | undefined): string {
  return migrationConnection(raw, "production");
}

function migrationFiles(directory: string) {
  const { entries } = v.parse(
    journalSchema,
    JSON.parse(readFileSync(join(directory, "meta/_journal.json"), "utf8")),
  );
  return entries.map(({ tag, when }, index) => {
    if (
      !/^\d{14}_[a-z0-9_]+$/u.test(tag) ||
      !Number.isSafeInteger(when) ||
      when <= (entries[index - 1]?.when ?? 0)
    ) {
      throw new Error("Invalid repository migration journal.");
    }
    const source = readFileSync(join(directory, `${tag}.sql`), "utf8");
    return {
      tag,
      created_at: String(when),
      hash: createHash("sha256").update(source).digest("hex"),
      requiresApproval:
        /\b(?:drop|truncate|delete|update|execute)\b|\b(?:set\s+not\s+null|alter\s+column)\b/iu.test(
          source,
        ),
      statements: source.split("--> statement-breakpoint"),
    };
  });
}

export function matchingHistoryLength(
  files: ReadonlyArray<{ created_at: string; hash: string }>,
  applied: unknown,
): number {
  const rows = v.parse(appliedSchema, applied);
  for (const [index, row] of rows.entries()) {
    const expected = files[index];
    if (row.created_at !== expected?.created_at || row.hash !== expected.hash) {
      throw new Error(
        "Database migration history diverges; reconcile it before deployment.",
      );
    }
  }
  return rows.length;
}

async function migrate(
  raw: string | undefined,
  target: Target,
  approvals: ReadonlySet<string> = new Set(),
  validateOnly = false,
  expectedPreviewHost?: string,
  previewDatabase: "neondb" | "foundly_preview" = "neondb",
  directory = root,
): Promise<void> {
  const { SQL } = await import("bun");
  const sql = new SQL(
    target === "preview"
      ? previewConnection(raw, expectedPreviewHost, previewDatabase)
      : migrationConnection(raw, target),
  );
  try {
    const files = migrationFiles(directory);
    const count = await sql.begin(async (tx) => {
      if (validateOnly) await tx`SET TRANSACTION READ ONLY`;
      else await tx`SELECT pg_advisory_xact_lock(543229974618321)`;
      // The journal is provisioned already. Do not grant database-wide CREATE
      // just to let Drizzle issue CREATE SCHEMA IF NOT EXISTS.
      if (target === "preview") {
        await tx`CREATE SCHEMA IF NOT EXISTS drizzle`;
        await tx`CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
          id serial PRIMARY KEY, hash text NOT NULL, created_at bigint
        )`;
        await tx`DO $$ BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
            CREATE ROLE app_runtime NOLOGIN;
          END IF;
        END $$`;
      }
      const applied: unknown = await tx`
        SELECT created_at::text, hash
        FROM drizzle.__drizzle_migrations ORDER BY created_at, id
      `;
      const appliedCount = matchingHistoryLength(files, applied);
      if (target === "production" && appliedCount === 0) {
        throw new Error(
          "Production migration history is empty; verify the baseline before deployment.",
        );
      }
      const pending = files.slice(appliedCount);
      if (target === "production") {
        for (const file of pending) {
          if (file.requiresApproval && !approvals.has(file.hash)) {
            throw new Error(
              `Production migration ${file.tag} needs explicit approval for SHA-256 ${file.hash}.`,
            );
          }
        }
      }
      if (validateOnly) return pending.length;
      for (const file of pending) {
        for (const statement of file.statements) {
          if (statement.trim() !== "") await tx.unsafe(statement).simple();
        }
        await tx`
          INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
          VALUES (${file.hash}, ${file.created_at}::bigint)
        `;
      }
      return pending.length;
    });
    process.stdout.write(
      `${target} migration journal verified; ${count} ${validateOnly ? "pending, no changes applied" : "applied"}.\n`,
    );
  } finally {
    await sql.close();
  }
}

export function migrateStaging(raw: string | undefined): Promise<void> {
  return migrate(raw, "staging");
}

export function migrateProduction(
  raw: string | undefined,
  approvals: ReadonlySet<string>,
  validateOnly = false,
): Promise<void> {
  return migrate(raw, "production", approvals, validateOnly);
}

export function previewConnection(
  raw: string | undefined,
  hostname: string | undefined,
  database: "neondb" | "foundly_preview" = "neondb",
): string {
  const url = new URL(raw ?? "");
  if (
    url.protocol !== "postgresql:" ||
    hostname === undefined ||
    hostname.length === 0 ||
    hostname === stageHost ||
    hostname === productionHost ||
    hostname !== url.hostname ||
    !hostname.endsWith(".neon.tech") ||
    url.pathname !== `/${database}`
  )
    throw new Error("Refusing an unverified preview database connection");
  url.search = "?sslmode=verify-full";
  return url.toString();
}

export function migratePreview(
  raw: string,
  hostname: string,
  database: "neondb" | "foundly_preview" = "neondb",
  directory = root,
): Promise<void> {
  return migrate(
    raw,
    "preview",
    new Set(),
    false,
    hostname,
    database,
    directory,
  );
}
