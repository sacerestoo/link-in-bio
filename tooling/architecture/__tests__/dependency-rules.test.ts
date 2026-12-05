import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, describe, expect, it } from "vite-plus/test";
import { linkDependencyCruiserTypeScript } from "../dependency-cruiser.ts";
import { createFixture, removeFixtures, type Fixture } from "../fixture.ts";

const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));

const sourceRoots = [
  "apps/web/src",
  "apps/server/src",
  "apps/cron/src",
  "packages/db/src",
  "packages/domain/src",
  "packages/subscription/src",
  "packages/ui/src",
  "packages/shared/src",
];

// Workspace imports resolve through tsconfig paths here; in the repository
// they resolve through Bun's node_modules links to the same real paths.
const tsconfig = JSON.stringify({
  compilerOptions: {
    baseUrl: ".",
    paths: {
      "@/*": ["./apps/web/src/*"],
      "@foundly/db": ["./packages/db/src/client.ts"],
      "@foundly/domain/*": ["./packages/domain/src/*"],
      "@foundly/subscription/*": ["./packages/subscription/src/*"],
      "@foundly/server": ["./apps/server/src/app.ts"],
      "@foundly/ui/*": ["./packages/ui/src/*"],
      "@foundly/shared/*": ["./packages/shared/src/*"],
    },
  },
});

const cruiseViolations = ({ root }: Fixture): Set<string> => {
  const result = spawnSync(
    join(repositoryRoot, "node_modules/.bin/depcruise"),
    [
      "--config",
      join(repositoryRoot, ".dependency-cruiser.ts"),
      "--ts-config",
      join(root, "tsconfig.json"),
      "--output-type",
      "err",
      ...sourceRoots.filter((path) => existsSync(join(root, path))),
    ],
    { cwd: root, encoding: "utf8" },
  );
  const output = `${result.stdout}${result.stderr}`;
  if (output.includes("missing-tsc-transpiler")) {
    throw new Error(`dependency-cruiser could not load TypeScript:\n${output}`);
  }
  return new Set(
    [...output.matchAll(/error ([a-z-]+):/gu)].map(
      (match): string => match[1] ?? "",
    ),
  );
};

const writeAll = (
  fixture: Fixture,
  files: Readonly<Record<string, string>>,
): void => {
  fixture.write("tsconfig.json", tsconfig);
  for (const [path, contents] of Object.entries(files)) {
    fixture.write(path, contents);
  }
};

beforeAll((): void => {
  linkDependencyCruiserTypeScript(repositoryRoot);
});
afterEach(removeFixtures);

describe("dependency-cruiser database boundary", (): void => {
  it("allows packages/db only from server and apps/cron", (): void => {
    const fixture = createFixture("depcruise-db-allowed-");
    writeAll(fixture, {
      "packages/db/src/client.ts": "export const schema = {};\n",
      "apps/server/src/auth.ts":
        'import { schema } from "@foundly/db";\nexport const service = schema;\n',
      "apps/cron/src/index.ts":
        'import { schema } from "@foundly/db";\nexport const job = schema;\n',
    });

    expect(cruiseViolations(fixture)).toEqual(new Set());
  });

  it("rejects packages/db outside server, cron, and packages/db", (): void => {
    const fixture = createFixture("depcruise-db-");
    writeAll(fixture, {
      "packages/db/src/client.ts": "export const schema = {};\n",
      "apps/web/src/routes/index.tsx":
        'import { schema } from "@foundly/db";\nexport const page = schema;\n',
      "apps/web/src/lib/api-client.ts":
        'import type { AppType } from "@foundly/server";\nexport type Client = AppType;\n',
      "apps/server/src/app.ts": "export type AppType = unknown;\n",
      "apps/server/src/http/auth.ts":
        'import { schema } from "@foundly/db";\nexport const authRoute = schema;\n',
      "packages/ui/src/components/leak.tsx":
        'import { schema } from "@foundly/db";\nexport const leak = schema;\n',
      "packages/subscription/src/creem.ts":
        'import { schema } from "@foundly/db";\nexport const auth = schema;\n',
    });

    expect(cruiseViolations(fixture)).toEqual(
      new Set([
        "database-modules-only-from-configured-boundary",
        "ui-not-to-database",
        "ui-only-to-shared",
        "subscription-not-to-web-code",
      ]),
    );
  });
});

describe("dependency-cruiser workspace resolution", (): void => {
  it("rejects a @foundly/* import that does not resolve", (): void => {
    const fixture = createFixture("depcruise-unresolved-");
    writeAll(fixture, {
      "packages/ui/src/lib/leak.ts":
        'import { schema } from "@foundly/undeclared";\nexport const leak = schema;\n',
    });

    expect(cruiseViolations(fixture)).toEqual(
      new Set(["workspace-imports-must-resolve"]),
    );
  });
});

describe("dependency-cruiser layering", (): void => {
  it("rejects imports that cross package and app layers", (): void => {
    const fixture = createFixture("depcruise-layers-");
    writeAll(fixture, {
      "apps/web/src/routes/__root.tsx": "export const layout = true;\n",
      "apps/web/src/lib/env.ts": "export const env = true;\n",
      "packages/shared/src/types/leak.ts":
        'import { cn } from "@foundly/ui/lib/utils";\nexport const leak = cn;\n',
      "packages/ui/src/lib/utils.ts":
        'import { layout } from "@/routes/__root";\nexport const cn = layout;\n',
      "packages/db/src/client.ts":
        'import { cn } from "@foundly/ui/lib/utils";\nexport const schema = cn;\n',
      "apps/cron/src/index.ts":
        'import { env } from "../../web/src/lib/env";\nexport const job = env;\n',
      "apps/web/src/features/auth/ui/form.tsx":
        'import { schema } from "@foundly/db";\nexport const form = schema;\n',
    });

    expect(cruiseViolations(fixture)).toEqual(
      new Set([
        "packages-not-to-apps",
        "apps-not-to-other-apps",
        "shared-not-to-app-code",
        "database-not-to-web-code",
        "database-modules-only-from-configured-boundary",
        "route-only-from-routes",
        "feature-ui-not-to-data-modules",
      ]),
    );
  });

  it("allows route imports from test files", (): void => {
    const fixture = createFixture("depcruise-app-tests-allowed-");
    writeAll(fixture, {
      "apps/web/src/routes/__root.tsx": "export const layout = true;\n",
      "apps/web/tests/lib/layout.test.ts":
        'import { layout } from "@/routes/__root";\nexport const route = layout;\n',
    });

    expect(cruiseViolations(fixture)).toEqual(new Set());
  });

  it("rejects route imports from runtime files", (): void => {
    const fixture = createFixture("depcruise-app-runtime-rejected-");
    writeAll(fixture, {
      "apps/web/src/routes/__root.tsx": "export const layout = true;\n",
      "apps/web/src/lib/routes.ts":
        'import { layout } from "@/routes/__root";\nexport const route = layout;\n',
    });

    expect(cruiseViolations(fixture)).toEqual(
      new Set(["route-only-from-routes"]),
    );
  });

  it("allows the generated route tree to import route modules", (): void => {
    const fixture = createFixture("depcruise-start-app-boundary-");
    writeAll(fixture, {
      "apps/web/src/routes/__root.tsx": "export const layout = true;\n",
      "apps/web/src/routeTree.gen.ts":
        'import { layout } from "@/routes/__root";\nexport const route = layout;\n',
    });

    expect(cruiseViolations(fixture)).toEqual(new Set());
  });
});

describe("dependency-cruiser feature rules", (): void => {
  it("rejects dependencies between feature domains", (): void => {
    const fixture = createFixture("depcruise-features-");
    writeAll(fixture, {
      "apps/web/src/routes/__root.tsx":
        'import { auth } from "@/features/auth/root";\nexport const layout = auth;\n',
      "apps/web/src/features/auth/root.ts":
        'import { request } from "@/features/requests/root";\nexport const auth = request;\n',
      "apps/web/src/features/requests/root.ts":
        "export const request = true;\n",
    });

    expect(cruiseViolations(fixture)).toContain("features-not-to-features");
  });
});

describe("dependency-cruiser orphan rule", (): void => {
  it("rejects feature modules that no app module imports", (): void => {
    const fixture = createFixture("depcruise-orphans-");
    writeAll(fixture, {
      "apps/web/src/routes/__root.tsx": "export const layout = true;\n",
      "apps/web/src/features/feedback/ui/orphan.tsx": "export {};\n",
    });

    expect(cruiseViolations(fixture)).toContain("no-orphans-in-web-code");
  });
});
