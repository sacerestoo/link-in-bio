import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Modules that must start with `import "server-only"`. */
export function checkServerOnlyMarkers(
  root: string,
  modules: readonly string[],
): string[] {
  return modules
    .filter((path) => existsSync(join(root, path)))
    .filter(
      (path) =>
        !/^import "server-only";$/mu.test(
          readFileSync(join(root, path), "utf8"),
        ),
    )
    .map(
      (path) =>
        `Add import "server-only" to ${path} so client bundles fail to import it.`,
    );
}
