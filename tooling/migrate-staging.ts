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

export function stagingConnection(raw: string | undefined): string {
  if (raw === undefined)
    throw new Error("Staging database connection missing.");
  const url = new URL(raw);
  if (
    url.protocol !== "postgresql:" ||
    url.hostname !== stageHost ||
    url.username !== stageRole ||
    url.pathname !== "/neondb" ||
    (url.port !== "" && url.port !== "5432")
  ) {
    throw new Error(
      "Only the dedicated Neon staging migration role is allowed.",
    );
  }
  url.search = "?sslmode=verify-full";
  return url.toString();
}

function migrationFiles() {
  const { entries } = v.parse(
    journalSchema,
    JSON.parse(readFileSync(join(root, "meta/_journal.json"), "utf8")),
  );
  return entries.map(({ tag, when }, index) => {
    if (
      !/^\d{14}_[a-z0-9_]+$/u.test(tag) ||
      !Number.isSafeInteger(when) ||
      when <= (entries[index - 1]?.when ?? 0)
    ) {
      throw new Error("Invalid staging migration journal.");
    }
    const source = readFileSync(join(root, `${tag}.sql`), "utf8");
    return {
      tag,
      created_at: String(when),
      hash: createHash("sha256").update(source).digest("hex"),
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
        "Staging migration history diverges; reconcile the staging database before deployment.",
      );
    }
  }
  return rows.length;
}

export async function migrateStaging(raw: string | undefined): Promise<void> {
  const { SQL } = await import("bun");
  const sql = new SQL(stagingConnection(raw));
  try {
    const files = migrationFiles();
    const count = await sql.begin(async (tx) => {
      await tx`SELECT pg_advisory_xact_lock(543229974618321)`;
      // The journal is provisioned already. Do not grant database-wide CREATE
      // just to let Drizzle issue CREATE SCHEMA IF NOT EXISTS.
      const applied: unknown = await tx`
        SELECT created_at::text, hash
        FROM drizzle.__drizzle_migrations ORDER BY created_at, id
      `;
      const pending = files.slice(matchingHistoryLength(files, applied));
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
      `Staging migration journal verified; ${count} applied.\n`,
    );
  } finally {
    await sql.close();
  }
}
