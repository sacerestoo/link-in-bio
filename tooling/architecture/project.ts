import type { ArchitectureConfig } from "./types.ts";

const configExtensions = [".js", ".cjs", ".mjs", ".ts", ".cts", ".mts"];

// Source roots of each workspace package. Lint globs, dependency-cruiser
// layers and the shape checks all read these paths.
const directories = {
  src: "apps/web/src",
  http: "apps/server/src/http",
  server: "apps/server/src",
  features: "apps/web/src/features",
  lib: "apps/web/src/lib",
  cron: "apps/cron/src",
  tokenManager: "apps/token-manager/src",
  liveVisitors: "apps/live-visitors/src",
  db: "packages/db/src",
  analytics: "packages/analytics/src",
  contracts: "packages/contracts/src",
  domain: "packages/domain/src",
  subscription: "packages/subscription/src",
  email: "packages/email/src",
  ui: "packages/ui/src",
  shared: "packages/shared/src",
} as const;

export const architecture = {
  directories,
  applicationDirectoryKeys: [
    "src",
    "http",
    "server",
    "cron",
    "tokenManager",
    "liveVisitors",
    "db",
    "analytics",
    "contracts",
    "domain",
    "subscription",
    "email",
    "ui",
    "shared",
  ],
  webDirectoryKeys: ["src"],
  // packages/db, pg and drizzle-orm are the database layer.
  databaseModulePathPatterns: [
    "packages/db/",
    "node_modules/(?:pg|drizzle-orm)/",
  ],
  // Only the server Worker and cron may import the database layer.
  // packages/db may import itself and its drivers.
  databaseImporterPathPatterns: [
    "apps/server/src/",
    "apps/cron/src/",
    "packages/db/",
    "node_modules/",
  ],
  sourceExtensions: [".ts", ".tsx"],
  additionalRootDirectories: [
    ".vite-hooks",
    ".github",
    ".vscode",
    ".zed",
    "docs",
    "scripts",
    "tooling",
  ],
  generatedDirectories: [
    ".cloudflare",
    ".git",
    ".pytest_cache",
    ".ruff_cache",
    ".venv",
    ".vercel",
    ".wrangler",
    "__pycache__",
    "dist",
    "node_modules",
  ],
  featureSubdirectories: ["__tests__", "content", "hooks", "items", "ui"],
  featureUi: {
    directory: "ui",
    extensions: [".tsx"],
  },
  singletonFiles: [
    {
      name: "Vite config",
      expectedPaths: [
        "vite.config.ts",
        "apps/web/vite.config.ts",
        "apps/server/vite.config.ts",
        "apps/cron/vite.config.ts",
        "apps/token-manager/vite.config.ts",
        "apps/live-visitors/vite.config.ts",
      ],
      prefix: "vite.config.",
      extensions: configExtensions,
    },
    {
      name: "Wrangler config",
      expectedPaths: [
        "apps/web/wrangler.jsonc",
        "apps/server/wrangler.jsonc",
        "apps/cron/wrangler.jsonc",
        "apps/token-manager/wrangler.jsonc",
        "apps/live-visitors/wrangler.jsonc",
      ],
      prefix: "wrangler.",
      extensions: [".json", ".jsonc", ".toml"],
    },
    {
      name: "Drizzle config",
      expectedPaths: ["packages/db/drizzle.config.ts"],
      prefix: "drizzle.config.",
      extensions: configExtensions,
    },
  ],
  packageManifest: "package.json",
  workspaces: {
    patterns: ["apps/*", "packages/*"],
    packages: [
      "apps/web",
      "apps/server",
      "apps/cron",
      "apps/token-manager",
      "apps/live-visitors",
      "apps/scrapper",
      "packages/subscription",
      "packages/email",
      "packages/db",
      "packages/analytics",
      "packages/contracts",
      "packages/domain",
      "packages/ui",
      "packages/shared",
    ],
  },
  cssDirectory: "packages/ui/src/styles",
  allowedCssFiles: ["apps/web/src/styles.css"],
  dependencyCruiserConfig: ".dependency-cruiser.ts",
  typeScriptConfig: "tsconfig.json",
} satisfies ArchitectureConfig<typeof directories>;
