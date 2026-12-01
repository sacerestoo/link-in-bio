import type { OxlintOverride } from "vite-plus/lint";
import {
  applicationSourceGlobs,
  architectureDirectories,
} from "../architecture/paths.ts";

const { http, features, cron, db, ui } = architectureDirectories;

export const webAppJsPlugins = [
  { name: "web-app", specifier: "./tooling/lint/web-app-rules.ts" },
  { name: "boundary", specifier: "./tooling/lint/boundary-rules.ts" },
] as const;

type RestrictedImport = Readonly<{
  name: string;
  message: string;
  allowTypeImports?: boolean;
}>;

type RestrictedPattern = Readonly<{
  group: string[];
  message: string;
}>;

const databaseBoundaryMessage =
  "packages/db is server-only: import it only from apps/server/src/** or apps/cron/src/**. Web pages and feature UI reach data through the server API.";

export const databaseImports = ["@grabbin/db", "drizzle-orm", "pg"] as const;

const restrictedImports = [
  {
    name: "lucide-react",
    message:
      "Import each icon from lucide-react/icons/<name>; the package root pulls every icon into the module graph.",
    allowTypeImports: true,
  },
  {
    name: "drizzle-orm/pg-core",
    message:
      "Define tables, enums and other pg-core objects in packages/db/src/schema/<domain>.ts.",
  },
  ...databaseImports.map((name) => ({
    name,
    message: databaseBoundaryMessage,
  })),
  {
    name: "drizzle-valibot",
    message: `Derive request and response schemas in ${features}/<name>/contracts.ts with v.pick.`,
  },
] as const satisfies readonly RestrictedImport[];

const restrictedPatterns = [
  {
    group: databaseImports.flatMap((name) => [`${name}/*`, `${name}/**`]),
    message: databaseBoundaryMessage,
  },
] as const satisfies readonly RestrictedPattern[];

export function restrictedImportsRule(
  allowed: readonly string[] = [],
): ["error", { paths: RestrictedImport[]; patterns: RestrictedPattern[] }] {
  const allowsDatabase = databaseImports.every((name) =>
    allowed.includes(name),
  );
  return [
    "error",
    {
      paths: restrictedImports.filter(({ name }) => !allowed.includes(name)),
      patterns: allowsDatabase
        ? []
        : restrictedPatterns.map(({ group, message }) => ({
            group: [...group],
            message,
          })),
    },
  ];
}

export const webAppRules = {
  "import/no-unassigned-import": ["error", { allow: ["server-only"] }],
  "eslint/no-restricted-imports": restrictedImportsRule(),
  "eslint/no-restricted-globals": [
    "error",
    {
      name: "fetch",
      message:
        "Put browser fetch calls in a feature's api.ts or queries.ts. Server, token-manager and cron Workers may call external services directly.",
    },
  ],
  "web-app/client-directive-placement": "error",
  "web-app/no-success-flag-effect": "error",
  "boundary/contract-from-contracts-module": "error",
  "boundary/contract-explicit-pick": "error",
} satisfies NonNullable<OxlintOverride["rules"]>;

export const webAppOverrides = [
  {
    files: applicationSourceGlobs,
    rules: {
      "boundary/no-re-export": "error",
      "import/max-dependencies": [
        "error",
        { max: 20, ignoreTypeImports: true },
      ],
    },
  },
  {
    files: [`${features}/*/ui/**`, `${ui}/**`],
    rules: { "web-app/client-directive-placement": "off" },
  },
  {
    files: [`${http}/**`, `${features}/*/api.ts`],
    rules: { "boundary/no-raw-body-read": "error" },
  },
  {
    files: [
      `${features}/*/api.ts`,
      `${features}/*/queries.ts`,
      "apps/server/src/**",
      `${cron}/**`,
      "apps/token-manager/src/**",
    ],
    rules: { "eslint/no-restricted-globals": "off" },
  },
  {
    files: ["apps/server/src/**", `${cron}/**`],
    rules: {
      "eslint/no-restricted-imports": restrictedImportsRule(databaseImports),
    },
  },
  {
    files: ["packages/db/**"],
    rules: {
      "eslint/no-restricted-imports": restrictedImportsRule(databaseImports),
    },
  },
  {
    files: [`${db}/schema/*.ts`],
    rules: {
      "eslint/no-restricted-imports": restrictedImportsRule([
        ...databaseImports,
        "drizzle-orm/pg-core",
      ]),
    },
  },
  {
    files: [`${features}/*/contracts.ts`],
    rules: {
      "eslint/no-restricted-imports": restrictedImportsRule([
        "drizzle-valibot",
      ]),
    },
  },
] satisfies OxlintOverride[];
