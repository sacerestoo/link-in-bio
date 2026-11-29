import type { OxlintConfig } from "vite-plus/lint";
import { webSourceGlobs } from "../architecture/paths.ts";
import {
  commonJsPlugins,
  commonLintCategories,
  commonLintOptions,
  commonPlugins,
  commonRuleOverrides,
  commonRules,
} from "./common";
import { reactJsPlugins, reactLint } from "./react";
import { tanstackQueryJsPlugins, tanstackQueryRules } from "./tanstack-query";
import { vitePlusJsPlugins, vitePlusRules } from "./vite-plus";
import { webAppJsPlugins, webAppOverrides, webAppRules } from "./web-app";

export type LintProfileSelection = Readonly<{
  react: boolean;
  vitePlus: boolean;
  tanstackQuery: boolean;
  webApp: boolean;
}>;

function reactOverrides(selection: LintProfileSelection) {
  if (!selection.react) return [];
  return [
    {
      files: webSourceGlobs,
      plugins: [...reactLint.plugins],
      rules: reactLint.rules,
    },
  ] satisfies NonNullable<OxlintConfig["overrides"]>;
}

export function createLintConfig(selection: LintProfileSelection) {
  return {
    plugins: [...commonPlugins],
    jsPlugins: [
      ...commonJsPlugins,
      ...(selection.react ? reactJsPlugins : []),
      ...(selection.vitePlus ? vitePlusJsPlugins : []),
      ...(selection.tanstackQuery ? tanstackQueryJsPlugins : []),
      ...(selection.webApp ? webAppJsPlugins : []),
    ],
    categories: commonLintCategories,
    rules: {
      ...commonRules,
      ...(selection.vitePlus ? vitePlusRules : {}),
      ...(selection.tanstackQuery ? tanstackQueryRules : {}),
      ...(selection.webApp ? webAppRules : {}),
    },
    options: commonLintOptions,
    overrides: [
      ...reactOverrides(selection),
      ...(selection.webApp ? webAppOverrides : []),
      ...commonRuleOverrides,
    ],
  } satisfies OxlintConfig;
}
