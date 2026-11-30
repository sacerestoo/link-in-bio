import { describe, expect, it } from "vite-plus/test";
import { lintFixture } from "../lint-fixture.ts";

const profiles = {
  react: true,
  vitePlus: true,
  tanstackQuery: true,
  webApp: true,
} as const;

const contract = `import { pick } from "valibot";
import { createInsertSchema } from "drizzle-valibot";
import { items } from "@/db/schema/items";

export const createItemInput = pick(createInsertSchema(items), ["name"]);
`;

const files = {
  "packages/db/src/schema/items.ts":
    'import { pgTable, text } from "drizzle-orm/pg-core";\n\nexport const items = pgTable("items", { name: text("name") });\n',
  "apps/web/src/features/items/contracts.ts": contract,
  "apps/web/src/features/items/model.ts":
    'import { pgTable } from "drizzle-orm/pg-core";\nimport { createSelectSchema } from "drizzle-valibot";\n\nexport const model = [pgTable, createSelectSchema];\n',
  "apps/web/src/lib/env.ts": "export const mode = process.env.NODE_ENV;\n",
  "packages/ui/src/lib/mode.ts": "export const mode = process.env.NODE_ENV;\n",
  "packages/db/drizzle.config.ts":
    "export const url = process.env.DATABASE_URL;\n",
  "apps/web/src/features/items/ui/region.tsx":
    'import { env } from "cloudflare:workers";\n\nexport const region = env;\n',
  "apps/web/src/features/items/api.ts":
    'export const loadItems = async (): Promise<Response> => fetch("/api/items");\n',
  "apps/web/src/features/items/queries.ts":
    'export const loadItems = async (): Promise<Response> => fetch("/api/items");\n',
  "apps/web/src/features/items/hooks.ts":
    'export const loadItems = async (): Promise<Response> => fetch("/api/items");\n',
  "apps/web/src/features/items/ui/item-photo.tsx":
    'export default function ItemPhoto() {\n  return <img src="/item.png" alt="Item" />;\n}\n',
  "apps/web/src/features/items/ui/callback-name.tsx":
    "type ItemProps = { render: () => void };\nexport const Item = ({ render }: ItemProps) => <button />;\n",
  "apps/server/src/http/items.ts":
    "export async function POST(request: Request): Promise<Response> {\n  return Response.json(await request.json());\n}\n",
  "packages/ui/src/lib/polyfill.ts":
    'import "valibot";\n\nexport const ready = true;\n',
  "apps/web/src/features/items/actions.ts":
    '"use server";\n\nimport { parseInput } from "@/lib/contract";\nimport { createItemInput } from "./contracts";\n\nexport const createItem = async (raw: unknown): Promise<string> => {\n  const input = parseInput(createItemInput, raw);\n  return input.name;\n};\n',
  "packages/db/src/client.ts":
    'import "server-only";\n\nexport const client = {};\n',
  "apps/server/src/http/auth.ts":
    'import { createDatabase } from "@grabbin/db";\nexport const authRoute = createDatabase;\n',
  "apps/server/src/auth.ts":
    'import { createDatabase } from "@grabbin/db";\nexport const service = createDatabase;\n',
  "apps/web/src/lib/auth.ts":
    'import { createDatabase } from "@grabbin/db";\nexport const service = createDatabase;\n',
  "apps/cron/src/jobs.ts":
    'import { createDatabase } from "@grabbin/db";\n\nexport const database = createDatabase;\n',
  "apps/server/src/twitch-provider-token.ts":
    'export const issueToken = async (): Promise<Response> => fetch("https://provider.example/token");\n',
  "apps/web/src/routes/index.tsx":
    'import { createDatabase } from "@grabbin/db";\n\nexport const database = createDatabase;\n',
  "packages/ui/src/components/leak.tsx":
    'import { schema } from "@grabbin/db";\n\nexport const leak = schema;\n',
  "packages/subscription/src/leak.ts":
    'import { profile } from "@grabbin/db/schema/profile";\n\nexport const leak = profile;\n',
  "packages/shared/src/leak.ts":
    'import { eq } from "drizzle-orm";\n\nexport const leak = eq;\n',
} as const satisfies Record<string, string>;

const codes = lintFixture(files, profiles);
const codesFor = (path: keyof typeof files): ReadonlySet<string> =>
  codes.get(path) ?? new Set();

describe("env access wiring", (): void => {
  it("limits direct env reads to env.ts and config files", (): void => {
    expect(codesFor("packages/ui/src/lib/mode.ts")).toContain(
      "env-access(no-direct-env)",
    );
    expect(codesFor("apps/web/src/features/items/ui/region.tsx")).toContain(
      "env-access(no-direct-env)",
    );
    expect(codesFor("apps/web/src/lib/env.ts")).not.toContain(
      "env-access(no-direct-env)",
    );
    expect(codesFor("apps/server/src/auth.ts")).not.toContain(
      "env-access(no-direct-env)",
    );
    expect(codesFor("packages/db/drizzle.config.ts")).not.toContain(
      "env-access(no-direct-env)",
    );
  });
});

describe("lint config wiring", (): void => {
  it("accepts a feature contract imported by relative path", (): void => {
    expect(codesFor("apps/web/src/features/items/actions.ts")).not.toContain(
      "boundary(contract-from-contracts-module)",
    );
  });

  it("keeps pgTable in db/schema and drizzle-valibot in contracts", (): void => {
    expect(codesFor("apps/web/src/features/items/model.ts")).toContain(
      "eslint(no-restricted-imports)",
    );
    expect(codesFor("packages/db/src/schema/items.ts")).not.toContain(
      "eslint(no-restricted-imports)",
    );
    expect(codesFor("apps/web/src/features/items/contracts.ts")).not.toContain(
      "eslint(no-restricted-imports)",
    );
  });

  it("allows fetch in feature api and query modules", (): void => {
    expect(codesFor("apps/web/src/features/items/hooks.ts")).toContain(
      "eslint(no-restricted-globals)",
    );
    expect(codesFor("apps/web/src/features/items/api.ts")).not.toContain(
      "eslint(no-restricted-globals)",
    );
    expect(codesFor("apps/web/src/features/items/queries.ts")).not.toContain(
      "eslint(no-restricted-globals)",
    );
    expect(codesFor("apps/server/src/twitch-provider-token.ts")).not.toContain(
      "eslint(no-restricted-globals)",
    );
  });

  it("runs boundary rules on Hono routes", (): void => {
    expect(codesFor("apps/server/src/http/items.ts")).toContain(
      "boundary(no-raw-body-read)",
    );
  });

  it("allows only the server-only side-effect import", (): void => {
    expect(codesFor("packages/ui/src/lib/polyfill.ts")).toContain(
      "import(no-unassigned-import)",
    );
    expect(codesFor("packages/db/src/client.ts")).not.toContain(
      "import(no-unassigned-import)",
    );
  });
});

describe("callback naming wiring", (): void => {
  it("requires on-prefixed function-valued props", (): void => {
    expect(
      codesFor("apps/web/src/features/items/ui/callback-name.tsx"),
    ).toContain("codebase(callback-on-prefix)");
  });
});

describe("database boundary wiring", (): void => {
  it("allows packages/db only in server and apps/cron", (): void => {
    expect(codesFor("apps/server/src/auth.ts")).not.toContain(
      "eslint(no-restricted-imports)",
    );
    expect(codesFor("apps/cron/src/jobs.ts")).not.toContain(
      "eslint(no-restricted-imports)",
    );
    expect(codesFor("apps/web/src/lib/auth.ts")).toContain(
      "eslint(no-restricted-imports)",
    );
  });

  it("rejects packages/db, its subpaths, and drivers everywhere else", (): void => {
    for (const path of [
      "apps/web/src/routes/index.tsx",
      "packages/ui/src/components/leak.tsx",
      "packages/subscription/src/leak.ts",
      "packages/shared/src/leak.ts",
    ] as const) {
      expect(codesFor(path)).toContain("eslint(no-restricted-imports)");
    }
  });
});
