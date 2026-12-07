import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vite-plus/test";
import {
  collectTailwindClassCandidates,
  findNonCanonicalTailwindClasses,
} from "./check-tailwind-canonical-classes.ts";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));

it("reports noncanonical Tailwind classes from className attributes", () => {
  const occurrences = collectTailwindClassCandidates(
    "fixture.tsx",
    '<div className="grid-cols-[var(--bento-columns)]" />',
  );

  expect(findNonCanonicalTailwindClasses(occurrences)).toEqual([
    {
      candidate: "grid-cols-[var(--bento-columns)]",
      canonical: "grid-cols-(--bento-columns)",
      filePath: "fixture.tsx",
      line: 1,
    },
  ]);
}, 15_000);

it("runs the check during commit validation, not on push", () => {
  const packageJson = readFileSync(
    resolve(repositoryRoot, "package.json"),
    "utf8",
  );
  const preCommitHook = readFileSync(
    resolve(repositoryRoot, ".vite-hooks/pre-commit"),
    "utf8",
  );
  const prePushHook = readFileSync(
    resolve(repositoryRoot, ".vite-hooks/pre-push"),
    "utf8",
  );

  expect(packageJson).toContain(
    '"check:tailwind-canonical-classes": "bun run tooling/check-tailwind-canonical-classes.ts"',
  );
  expect(packageJson).toMatch(
    /"check": "[^"]*bun run check:tailwind-canonical-classes/u,
  );
  expect(preCommitHook).toContain("bun run check");
  expect(prePushHook).toContain("ruff check .");
  expect(prePushHook).toContain("ruff format --check .");
  expect(prePushHook).not.toContain("bun run check:tailwind-canonical-classes");
  expect(prePushHook).not.toContain("vp run -r --concurrency-limit 1 test");
  expect(prePushHook).not.toContain("vp run -r build");
});
