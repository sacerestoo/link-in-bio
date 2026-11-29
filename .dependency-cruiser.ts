import {
  applicationDirectories,
  architecture,
  architectureDirectories,
} from "./tooling/architecture/paths.ts";

function escapePattern(path: string): string {
  return path.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

const directory = (key: keyof typeof architectureDirectories): string =>
  escapePattern(architectureDirectories[key]);

const routesPath = escapePattern(`${architectureDirectories.src}/routes`);
const routeTreePath = `${directory("src")}/routeTree\\.gen\\.ts$`;
const httpPath = directory("http");
const featurePath = directory("features");
const cronPath = directory("cron");
const databasePath = directory("db");
const subscriptionPath = directory("subscription");
const uiPath = directory("ui");
const sharedPath = directory("shared");
const testPath = "/(tests?|__tests__)/|\\.(test|spec)\\.";
const databaseModulePath = `^(?:${architecture.databaseModulePathPatterns.join("|")})`;
const databaseImporterPath = `^(?:${architecture.databaseImporterPathPatterns.join("|")})`;
const sharedForbiddenPath = `^(?:${applicationDirectories
  .filter((path) => path !== architectureDirectories.shared)
  .map((path) => escapePattern(path))
  .join("|")})/`;
const runtimeImporterPath = `^(?!.*(?:${testPath}))`;

export default {
  forbidden: [
    {
      name: "database-modules-only-from-configured-boundary",
      comment:
        "packages/db, pg and drizzle-orm may only be imported by apps/server/src/** and apps/cron/src/**.",
      severity: "error",
      from: { pathNot: databaseImporterPath },
      to: { path: databaseModulePath },
    },
    {
      name: "workspace-imports-must-resolve",
      comment:
        "A @grabbin/* import must resolve: declare the workspace dependency in package.json. An unresolved import would hide it from every layer rule.",
      severity: "error",
      from: {},
      to: { couldNotResolve: true, path: "^@grabbin/" },
    },
    {
      name: "ui-not-to-database",
      comment: "packages/ui must never import packages/db (even type-only).",
      severity: "error",
      from: { path: `^${uiPath}/` },
      to: { path: `^(?:${databasePath}/|packages/db/)` },
    },
    {
      name: "packages-not-to-apps",
      comment: "Workspace packages must not depend on apps/.",
      severity: "error",
      from: { path: "^packages/" },
      to: { path: "^apps/" },
    },
    {
      name: "apps-not-to-other-apps",
      comment:
        "Apps must not import one another, except web may import the server app type.",
      severity: "error",
      from: { path: "^apps/([^/]+)/" },
      to: {
        path: "^apps/",
        pathNot: "^apps/$1/",
        dependencyTypesNot: ["type-only"],
      },
    },
    {
      name: "ui-only-to-shared",
      comment:
        "packages/ui renders on the client; it may use packages/shared and packages/domain but not db, subscription, or app code.",
      severity: "error",
      from: { path: `^${uiPath}/` },
      to: {
        path: `^(?:${databasePath}|${subscriptionPath}|${cronPath})/`,
      },
    },
    {
      name: "subscription-not-to-web-code",
      comment:
        "packages/subscription reads through Better Auth's adapter; it must not import db, ui, or app code.",
      severity: "error",
      from: { path: `^${subscriptionPath}/` },
      to: { path: `^(?:${databasePath}|${uiPath}|apps)/` },
    },
    {
      name: "features-not-to-features",
      comment: "Features must not depend on other features.",
      severity: "error",
      from: { path: `^${featurePath}/([^/]+)/` },
      to: {
        path: `^${featurePath}/`,
        pathNot: `^${featurePath}/$1/`,
      },
    },
    {
      name: "shared-not-to-app-code",
      comment:
        "packages/shared is the lowest layer: types and validation only, no other workspace code.",
      severity: "error",
      from: { path: `^${sharedPath}/` },
      to: { path: sharedForbiddenPath },
    },
    {
      name: "database-not-to-web-code",
      comment:
        "packages/db is a low layer: schema and client must not import apps, ui, or subscription.",
      severity: "error",
      from: { path: `^${databasePath}/` },
      to: { path: `^(?:apps|${uiPath}|${subscriptionPath})/` },
    },
    {
      name: "route-only-from-routes",
      comment:
        "TanStack route files stay in src/routes; only the generated router tree and test files may import them from outside the route directory.",
      severity: "error",
      from: {
        path: runtimeImporterPath,
        pathNot: `^(?:${routesPath}/|${routeTreePath})`,
      },
      to: { path: `^${routesPath}/` },
    },
    {
      name: "feature-ui-not-to-data-modules",
      comment:
        "Feature UI renders on the client; it reaches data through api.ts or Server Functions, never packages/db or packages/subscription.",
      severity: "error",
      from: { path: `^${featurePath}/[^/]+/ui/` },
      to: {
        path: `^(?:${databasePath}|${subscriptionPath})/`,
        dependencyTypesNot: ["type-only"],
      },
    },
    {
      name: "no-orphans-in-web-code",
      comment:
        "HTTP route and feature source files should be used by the application.",
      severity: "error",
      from: {
        orphan: true,
        path: `^(?:${httpPath}|${featurePath})/`,
        pathNot: testPath,
      },
      to: {},
    },
  ],
  options: {
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".tsx", ".js", ".mjs", ".json"],
    },
    tsPreCompilationDeps: true,
  },
};
