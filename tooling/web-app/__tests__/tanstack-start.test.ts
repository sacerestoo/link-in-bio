import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vite-plus/test";
import {
  checkTanStackStartShape,
  dopplerWebDevCommand,
} from "../tanstack-start.ts";

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true });
});

const createProject = (dev = "vp dev"): string => {
  const root = mkdtempSync(join(tmpdir(), "tanstack-start-shape-"));
  roots.push(root);

  const app = join(root, "apps/web");
  mkdirSync(join(app, "src/routes"), { recursive: true });
  writeFileSync(
    join(app, "package.json"),
    JSON.stringify({
      scripts: {
        dev,
        build: "vp build",
        test: "vp test run",
      },
      dependencies: { "@tanstack/react-start": "1.0.0" },
      devDependencies: { "@cloudflare/vite-plugin": "1.0.0" },
    }),
  );
  writeFileSync(
    join(app, "vite.config.ts"),
    [
      'import { cloudflare } from "@cloudflare/vite-plugin";',
      'import { tanstackStart } from "@tanstack/react-start/plugin/vite";',
      'import { defineConfig } from "vite-plus";',
      "export default defineConfig({ plugins: [cloudflare(), tanstackStart()] });",
    ].join("\n"),
  );
  writeFileSync(join(app, "wrangler.jsonc"), '{ "main": "./src/server.ts" }');
  writeFileSync(join(app, "src/router.tsx"), "export {};\n");
  writeFileSync(join(app, "src/server.ts"), "export {};\n");
  writeFileSync(join(app, "src/routes/index.tsx"), "export {};\n");

  return root;
};

describe("TanStack Start web architecture", () => {
  it("accepts a Vite Plus Cloudflare Worker app", () => {
    expect(checkTanStackStartShape(createProject())).toEqual([]);
  });

  it("accepts the dev-only Doppler wrapper around Vite Plus", () => {
    expect(
      checkTanStackStartShape(createProject(dopplerWebDevCommand)),
    ).toEqual([]);
    expect(
      checkTanStackStartShape(
        createProject(dopplerWebDevCommand.replace("vp dev", "vite")),
      ),
    ).toContain("apps/web dev script must use Vite Plus (vp).");
  });

  it("rejects framework adapters and tests left in src", () => {
    const root = createProject();
    const app = join(root, "apps/web");
    mkdirSync(join(app, "src/compat"), { recursive: true });
    writeFileSync(join(app, "src/compat/link.tsx"), "export {};\n");
    writeFileSync(join(app, "src/routes/home.test.ts"), "export {};\n");

    const errors = checkTanStackStartShape(root);

    expect(errors).toContain(
      "Remove legacy web compatibility path apps/web/src/compat.",
    );
    expect(errors).toContain(
      "Move web test files out of apps/web/src: apps/web/src/routes/home.test.ts.",
    );
  });

  it("requires Vite Plus scripts and the TanStack Start Worker", () => {
    const root = createProject();
    const app = join(root, "apps/web");
    writeFileSync(
      join(app, "package.json"),
      JSON.stringify({ scripts: { dev: "vite", build: "vite build" } }),
    );
    writeFileSync(
      join(app, "vite.config.ts"),
      'import { defineConfig } from "vite";',
    );
    writeFileSync(join(app, "wrangler.jsonc"), '{ "main": "./worker.ts" }');

    const errors = checkTanStackStartShape(root);

    expect(errors).toContain("apps/web dev script must use Vite Plus (vp).");
    expect(errors).toContain("apps/web build script must use Vite Plus (vp).");
    expect(errors).toContain("apps/web test script must use Vite Plus (vp).");
    expect(errors).toContain("apps/web/vite.config.ts must use Vite Plus.");
    expect(errors).toContain(
      "apps/web/vite.config.ts must configure TanStack Start.",
    );
    expect(errors).toContain(
      "apps/web/vite.config.ts must configure Cloudflare Workers.",
    );
    expect(errors).toContain(
      "apps/web/wrangler.jsonc must point to src/server.ts.",
    );
  });
});
