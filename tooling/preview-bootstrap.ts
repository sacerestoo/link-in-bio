import { spawnSync } from "node:child_process";
import { previewConnection } from "./migrate-database";

export async function bootstrapPreviewPilot(
  pr: string,
  databaseUrl: string,
  password: string,
) {
  if (pr !== "181")
    throw new Error("The bootstrap can only redeploy the isolated pilot.");
  const host = "ep-shy-shadow-aoiti1rv.c-2.ap-southeast-1.aws.neon.tech";
  const url = new URL(previewConnection(databaseUrl, host, "foundly_preview"));
  if (url.username !== "foundly_preview_owner")
    throw new Error("Invalid pilot role");
  // The pilot was first deployed manually. Align only its synthetic user's
  // stored password with the stable workflow seed before running the smoke test.
  const hash = spawnSync(
    "bun",
    [
      "-e",
      'import { hashPassword } from "better-auth/crypto"; console.log(await hashPassword(await Bun.stdin.text()));',
    ],
    {
      cwd: "apps/server",
      input: password,
      encoding: "utf8",
    },
  );
  if (hash.status !== 0 || !hash.stdout.trim())
    throw new Error("Could not align the pilot test account");
  const { SQL } = await import("bun");
  const sql = new SQL(url.toString());
  try {
    await sql`UPDATE public.account SET password = ${hash.stdout.trim()}
      WHERE provider_id = 'credential'
      AND user_id = (SELECT id FROM public."user" WHERE email = 'preview-test@example.invalid')`;
  } finally {
    await sql.close();
  }
  return { host, url, hyperdriveId: "38db7c273ab443569cfbc66f8803e564" };
}
