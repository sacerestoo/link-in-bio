import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { scrapperMetadataResponseFieldsSchema } from "../packages/contracts/src/metadata";
import { providerDataContracts } from "../packages/contracts/src/providers";
import { checkProviderDefinitionRegistry } from "../tooling/provider-definition-files";

const schemaPath = "apps/scrapper/contracts/provider_data.schema.json";
const typesPath = "apps/scrapper/contracts/provider_data_types.py";
const responseTypesPath = "apps/scrapper/contracts/provider_response_types.py";
const pythonTypesPath = "contracts/provider_data_types.py";
const pythonResponseTypesPath = "contracts/provider_response_types.py";
await checkProviderDefinitionRegistry();
type JsonSchema = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonSchema =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const toJsonSchema = (value: unknown): JsonSchema => {
  if (!isRecord(value)) throw new TypeError("Invalid JSON Schema object.");
  return value;
};

const providerDataContractSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Foundly Scrapper provider_data contract",
  oneOf: providerDataContracts.map(({ provider, schema }) => ({
    type: "object",
    properties: {
      provider: { const: provider },
      provider_data: schema,
    },
    required: ["provider", "provider_data"],
    additionalProperties: true,
  })),
};

const providerDataContractJson = (): string => {
  const json = JSON.stringify(providerDataContractSchema, null, 2)
    .replaceAll(
      /"required": \[\n\s*"([^"]+)",\n\s*"([^"]+)",\n\s*"([^"]+)"\n\s*\]/gu,
      '"required": ["$1", "$2", "$3"]',
    )
    .replaceAll(
      /"required": \[\n\s*"([^"]+)",\n\s*"([^"]+)"\n\s*\]/gu,
      '"required": ["$1", "$2"]',
    );
  return `${json}\n`;
};

const runRuff = (args: string[], path: string, source: string): string => {
  const result = spawnSync(
    "uv",
    ["run", "--extra", "lint", "ruff", ...args, "--stdin-filename", path, "-"],
    {
      cwd: "apps/scrapper",
      encoding: "utf8",
      input: source,
    },
  );
  if (result.error !== undefined) throw result.error;
  if (result.status !== 0)
    throw new Error(`Ruff could not process ${path}: ${result.stderr}`);
  return result.stdout;
};

const formatPython = (path: string, source: string): string => {
  const formatted = runRuff(["format"], path, source);
  return runRuff(["check", "--fix", "--select", "I"], path, formatted);
};

const pythonIdentifier = (value: string): string =>
  value.replaceAll(/[^a-zA-Z0-9_]/gu, "_");

const pascalCase = (value: string): string =>
  value
    .split("_")
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join("");

const schemaPythonType = (
  schema: JsonSchema,
  className: string,
  declarations: string[],
): string => {
  if (schema.$ref !== undefined)
    throw new TypeError("Unsupported provider-data reference.");

  if (schema.const !== undefined) {
    if (typeof schema.const !== "string")
      throw new TypeError("Only string literals are supported in contracts.");
    return `Literal[${JSON.stringify(schema.const)}]`;
  }
  if (schema.enum !== undefined) {
    if (!Array.isArray(schema.enum))
      throw new TypeError("Provider-data enums must be arrays.");
    const enumValues: unknown[] = schema.enum;
    const stringValues = enumValues.filter(
      (value): value is string => typeof value === "string",
    );
    if (stringValues.length !== enumValues.length)
      throw new TypeError("Only string enums are supported in contracts.");
    return `Literal[${stringValues.map((value) => JSON.stringify(value)).join(", ")}]`;
  }

  const variants = schema.anyOf ?? schema.oneOf;
  if (Array.isArray(variants)) {
    const schemas = variants.map((variant) => toJsonSchema(variant));
    const literalValues = schemas.map((variant) => variant.const);
    if (
      literalValues.length > 0 &&
      literalValues.every((value): value is string => typeof value === "string")
    )
      return `Literal[${literalValues.map((value) => JSON.stringify(value)).join(", ")}]`;

    const types = schemas.map((variant, index) =>
      schemaPythonType(
        variant,
        `${className}Variant${index + 1}`,
        declarations,
      ),
    );
    return [...new Set(types)].join(" | ");
  }

  if (schema.type === "array") {
    return `list[${schemaPythonType(
      toJsonSchema(schema.items),
      `${className}Item`,
      declarations,
    )}]`;
  }

  if (schema.type === "string") return "str";
  if (schema.type === "integer") return "int";
  if (schema.type === "number") return "float";
  if (schema.type === "boolean") return "bool";
  if (schema.type === "null") return "None";

  if (schema.type !== "object")
    throw new TypeError(
      `Unsupported provider-data schema: ${JSON.stringify(schema)}`,
    );
  if (schema.patternProperties !== undefined) {
    if (!isRecord(schema.patternProperties))
      throw new TypeError(
        "Provider-data records must define their value type.",
      );
    const valueSchema = Object.values(schema.patternProperties)[0];
    if (valueSchema === undefined)
      throw new TypeError(
        "Provider-data records must define their value type.",
      );
    return `dict[str, ${schemaPythonType(
      toJsonSchema(valueSchema),
      `${className}Value`,
      declarations,
    )}]`;
  }

  const properties = isRecord(schema.properties) ? schema.properties : {};

  const typeName = pythonIdentifier(className);
  const fields = Object.entries(properties).map(
    ([fieldName, fieldSchema]) =>
      `    ${pythonIdentifier(fieldName)}: ${schemaPythonType(
        toJsonSchema(fieldSchema),
        `${typeName}${pascalCase(fieldName)}`,
        declarations,
      )}`,
  );
  declarations.push(
    `class ${typeName}(TypedDict, total=False):\n${fields.join("\n") || "    pass"}`,
  );
  return typeName;
};

const pythonTypeDefinitions = (): string => {
  const declarations: string[] = [];
  const providerClasses = providerDataContracts.map(({ provider, schema }) => {
    const typeName = `${pascalCase(provider)}ProviderData`;
    schemaPythonType(toJsonSchema(schema), typeName, declarations);
    return { provider, typeName };
  });
  const providerMapFields = providerClasses
    .map(({ provider, typeName }) => `    ${provider}: ${typeName}`)
    .join("\n");
  const providerUnion = providerClasses
    .map(({ typeName }) => typeName)
    .join(" | ");

  const typingImports = ["TypeAlias", "TypedDict"];
  if (declarations.some((declaration) => declaration.includes("Literal[")))
    typingImports.unshift("Literal");

  return [
    "# Generated from packages/contracts/src/provider-data.ts. Do not edit.",
    "from __future__ import annotations",
    "",
    `from typing import ${typingImports.join(", ")}`,
    "",
    ...declarations,
    "",
    `class ProviderDataByProvider(TypedDict):\n${providerMapFields}`,
    "",
    `ProviderData: TypeAlias = ${providerUnion}`,
    "",
  ].join("\n");
};

const pythonMetadataResponseFieldDefinitions = (): string => {
  const schema = toJsonSchema(scrapperMetadataResponseFieldsSchema);
  if (schema.type !== "object")
    throw new TypeError("Invalid Scrapper metadata response schema.");

  const declarations: string[] = [];
  const properties = isRecord(schema.properties) ? schema.properties : {};
  const fields = Object.entries(properties).map(
    ([fieldName, fieldSchema]) =>
      `    ${pythonIdentifier(fieldName)}: ${schemaPythonType(
        toJsonSchema(fieldSchema),
        `MetadataResponse${pascalCase(fieldName)}`,
        declarations,
      )}`,
  );
  const typingImports = ["TypedDict"];
  if (fields.some((field) => field.includes("Literal[")))
    typingImports.unshift("Literal");

  return [
    "# Generated from packages/contracts/src/metadata.ts. Do not edit.",
    `from typing import ${typingImports.join(", ")}`,
    "",
    `class MetadataResponseFields(TypedDict):\n${fields.join("\n")}`,
    "",
    ...declarations,
  ].join("\n");
};

const pythonResponseTypeDefinitions = (): string => {
  const providerClasses = providerDataContracts.map(({ provider }) => ({
    provider,
    typeName: `${pascalCase(provider)}ProviderData`,
    responseTypeName: `${pascalCase(provider)}MetadataResponse`,
  }));
  const providerImports = providerClasses
    .map(({ typeName }) => `    ${typeName},`)
    .join("\n");
  const responseTypes = providerClasses
    .map(
      ({ provider, typeName, responseTypeName }) =>
        `class ${responseTypeName}(MetadataResponseFields):\n    provider: Literal["${provider}"]\n    provider_data: ${typeName}`,
    )
    .join("\n\n");
  const responseUnion = providerClasses
    .map(({ responseTypeName }) => responseTypeName)
    .join(" | ");

  return [
    "# Generated from packages/contracts/src/metadata.ts and provider-data.ts. Do not edit.",
    "from typing import Literal, TypeAlias",
    "",
    "from contracts.metadata_response_fields import MetadataResponseFields",
    "from contracts.provider_data_types import (",
    providerImports,
    ")",
    "",
    responseTypes,
    "",
    `MetadataResponse: TypeAlias = ${responseUnion}`,
    "",
  ].join("\n");
};

const outputs = [
  [schemaPath, providerDataContractJson()],
  [typesPath, formatPython(pythonTypesPath, pythonTypeDefinitions())],
  [
    "apps/scrapper/contracts/metadata_response_fields.py",
    formatPython(
      "contracts/metadata_response_fields.py",
      pythonMetadataResponseFieldDefinitions(),
    ),
  ],
  [
    responseTypesPath,
    formatPython(pythonResponseTypesPath, pythonResponseTypeDefinitions()),
  ],
] as const;
const checkOnly = process.argv.includes("--check");

for (const [path, expected] of outputs) {
  const actual = await readFile(path, "utf8").catch(() => null);
  if (checkOnly && actual !== expected)
    throw new Error(`Run bun run sync:provider-data-contract for ${path}.`);
  if (!checkOnly) await writeFile(path, expected);
}
