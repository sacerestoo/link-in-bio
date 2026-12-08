import { readdir } from "node:fs/promises";
import { providerDefinitions } from "../packages/contracts/src/providers";

export type ProviderDefinitionRegistryIssues = {
  duplicateProviderIds: string[];
  missingFiles: string[];
  unregisteredFiles: string[];
};

const helperFiles = new Set([
  "definition.ts",
  "index.ts",
  "look-types.ts",
  "shared.ts",
]);

export const findProviderDefinitionRegistryIssues = (
  providerIds: readonly string[],
  files: readonly string[],
): ProviderDefinitionRegistryIssues => {
  const definitionFiles = files
    .filter((file) => file.endsWith(".ts") && !helperFiles.has(file))
    .toSorted();
  const expectedFiles = providerIds
    .map((provider) => `${provider.replaceAll("_", "-")}.ts`)
    .toSorted();
  const uniqueExpectedFiles = new Set(expectedFiles);
  const registeredFiles = new Set(definitionFiles);

  return {
    duplicateProviderIds: [
      ...new Set(
        providerIds.filter(
          (provider, index) => providerIds.indexOf(provider) !== index,
        ),
      ),
    ].toSorted(),
    missingFiles: [...uniqueExpectedFiles]
      .filter((file) => !registeredFiles.has(file))
      .toSorted(),
    unregisteredFiles: definitionFiles
      .filter((file) => !uniqueExpectedFiles.has(file))
      .toSorted(),
  };
};

export const checkProviderDefinitionRegistry = async (): Promise<void> => {
  const providerFiles = await readdir("packages/contracts/src/providers");
  const issues = findProviderDefinitionRegistryIssues(
    providerDefinitions.map(({ targetRules: { provider } }) => provider),
    providerFiles,
  );
  const errors = Object.entries(issues)
    .filter(([, values]) => values.length > 0)
    .map(([issue, values]) => `${issue}: ${values.join(", ")}`);
  if (errors.length > 0)
    throw new Error(
      `Provider definitions and providers/index.ts do not match (${errors.join("; ")}).`,
    );
};
