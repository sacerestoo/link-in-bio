import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

export const dopplerWebDevCommand =
  "doppler run --project foundly --config dev --no-fallback -- bun --no-env-file ../../tooling/doppler-env.ts web bun --no-env-file run vp dev";

const testFilePattern = /\.(?:test|spec)\.[cm]?[jt]sx?$/u;

const findTestFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return findTestFiles(path);
    return testFilePattern.test(entry.name) ? [path] : [];
  });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readRecord = (path: string): Record<string, unknown> | undefined => {
  try {
    const value: unknown = JSON.parse(readFileSync(path, "utf8"));
    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
};

const getRecord = (
  record: Readonly<Record<string, unknown>> | undefined,
  key: string,
): Record<string, unknown> | undefined => {
  const value = record?.[key];
  return isRecord(value) ? value : undefined;
};

export const checkTanStackStartShape = (root: string): string[] => {
  const app = join(root, "apps/web");
  const src = join(app, "src");
  const errors: string[] = [];
  const requiredPaths = [
    "src/routes",
    "src/router.tsx",
    "src/server.ts",
    "vite.config.ts",
    "wrangler.jsonc",
  ];

  for (const path of requiredPaths) {
    if (!existsSync(join(app, path)))
      errors.push(`TanStack Start requires apps/web/${path}.`);
  }

  const removedPaths = [
    "next.config.ts",
    "next-env.d.ts",
    "worker.ts",
    "src/compat",
    "src/link.tsx",
    "src/image.tsx",
    "src/lib/start-server-api-client.ts",
    "src/lib/server-api-client-core.ts",
  ];
  for (const path of removedPaths) {
    if (existsSync(join(app, path)))
      errors.push(`Remove legacy web compatibility path apps/web/${path}.`);
  }

  if (existsSync(src)) {
    for (const path of findTestFiles(src)) {
      errors.push(
        `Move web test files out of apps/web/src: ${relative(root, path)}.`,
      );
    }
  }

  const packageJson = readRecord(join(app, "package.json"));
  if (packageJson === undefined) {
    errors.push("apps/web/package.json must be valid JSON.");
  } else {
    const scripts = getRecord(packageJson, "scripts");
    for (const name of ["dev", "build", "test"]) {
      const script = scripts?.[name];
      const usesVp = typeof script === "string" && script.startsWith("vp ");
      const usesDoppler = name === "dev" && script === dopplerWebDevCommand;
      if (!(usesVp || usesDoppler))
        errors.push(`apps/web ${name} script must use Vite Plus (vp).`);
    }

    const dependencies = {
      ...getRecord(packageJson, "dependencies"),
      ...getRecord(packageJson, "devDependencies"),
    };
    for (const name of ["vinext", "next", "react-server-dom-webpack"]) {
      if (name in dependencies)
        errors.push(`Remove legacy web dependency ${name} from apps/web.`);
    }
    if (!("@tanstack/react-start" in dependencies))
      errors.push("apps/web must depend on @tanstack/react-start.");
    if (!("@cloudflare/vite-plugin" in dependencies))
      errors.push("apps/web must use @cloudflare/vite-plugin.");
  }

  const viteConfigPath = join(app, "vite.config.ts");
  if (existsSync(viteConfigPath)) {
    const viteConfig = readFileSync(viteConfigPath, "utf8");
    if (!/from ["']vite-plus["']/u.test(viteConfig))
      errors.push("apps/web/vite.config.ts must use Vite Plus.");
    if (!viteConfig.includes("@tanstack/react-start/plugin/vite"))
      errors.push("apps/web/vite.config.ts must configure TanStack Start.");
    if (!viteConfig.includes("@cloudflare/vite-plugin"))
      errors.push("apps/web/vite.config.ts must configure Cloudflare Workers.");
  }

  const wranglerConfigPath = join(app, "wrangler.jsonc");
  if (existsSync(wranglerConfigPath)) {
    const wranglerConfig = readFileSync(wranglerConfigPath, "utf8");
    if (!/"main"\s*:\s*"\.\/src\/server\.ts"/u.test(wranglerConfig))
      errors.push("apps/web/wrangler.jsonc must point to src/server.ts.");
  }

  return errors;
};
