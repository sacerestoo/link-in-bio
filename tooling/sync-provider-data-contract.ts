import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { providerDataSchemas } from "../packages/contracts/src/provider-data";

const schemaPath = "apps/scrapper/contracts/provider_data.schema.json";
const typesPath = "apps/scrapper/contracts/provider_data_types.py";
const responseTypesPath = "apps/scrapper/contracts/provider_response_types.py";
const pythonTypesPath = "contracts/provider_data_types.py";
const pythonResponseTypesPath = "contracts/provider_response_types.py";
const schemaDialect = "https://json-schema.org/draft/2020-12/schema";

type JsonSchema = {
  $ref?: string;
  type?: string;
  anyOf?: JsonSchema[];
  oneOf?: JsonSchema[];
  items?: JsonSchema;
  properties?: Record<string, JsonSchema>;
  patternProperties?: Record<string, JsonSchema>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isJsonSchema = (value: unknown): value is JsonSchema => {
  if (!isRecord(value)) return false;
  if (value.$ref !== undefined && typeof value.$ref !== "string") return false;
  if (value.type !== undefined && typeof value.type !== "string") return false;
  if (
    value.anyOf !== undefined &&
    (!Array.isArray(value.anyOf) ||
      value.anyOf.some((schema) => !isJsonSchema(schema)))
  )
    return false;
  if (
    value.oneOf !== undefined &&
    (!Array.isArray(value.oneOf) ||
      value.oneOf.some((schema) => !isJsonSchema(schema)))
  )
    return false;
  if (value.items !== undefined && !isJsonSchema(value.items)) return false;
  if (
    value.properties !== undefined &&
    (!isRecord(value.properties) ||
      Object.values(value.properties).some((schema) => !isJsonSchema(schema)))
  )
    return false;
  if (
    value.patternProperties !== undefined &&
    (!isRecord(value.patternProperties) ||
      Object.values(value.patternProperties).some(
        (schema) => !isJsonSchema(schema),
      ))
  )
    return false;
  return true;
};

const providerDataContractSchema = {
  $schema: schemaDialect,
  title: "Grabbin Scrapper provider_data contract",
  oneOf: Object.entries(providerDataSchemas).map(([provider, schema]) => ({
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
    ["run", "ruff", ...args, "--stdin-filename", path, "-"],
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
    throw new TypeError(`Unsupported provider-data reference: ${schema.$ref}`);

  const variants = schema.anyOf ?? schema.oneOf;
  if (Array.isArray(variants)) {
    const types = variants.map((variant, index) =>
      schemaPythonType(
        variant,
        `${className}Variant${index + 1}`,
        declarations,
      ),
    );
    return [...new Set(types)].join(" | ");
  }

  if (schema.type === "array") {
    if (schema.items === undefined)
      throw new TypeError("Provider-data arrays must define their item type.");
    return `list[${schemaPythonType(
      schema.items,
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
    const valueSchema = Object.values(schema.patternProperties)[0];
    if (valueSchema === undefined)
      throw new TypeError(
        "Provider-data records must define their value type.",
      );
    return `dict[str, ${schemaPythonType(
      valueSchema,
      `${className}Value`,
      declarations,
    )}]`;
  }

  const properties = schema.properties ?? {};

  const typeName = pythonIdentifier(className);
  const fields = Object.entries(properties).map(
    ([fieldName, fieldSchema]) =>
      `    ${pythonIdentifier(fieldName)}: ${schemaPythonType(
        fieldSchema,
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
  const providerClasses = Object.entries(providerDataSchemas).map(
    ([provider, rawSchema]) => {
      const typeName = `${pascalCase(provider)}ProviderData`;
      const schema: unknown = JSON.parse(JSON.stringify(rawSchema));
      if (!isJsonSchema(schema))
        throw new TypeError(`Invalid JSON Schema for ${provider}.`);
      schemaPythonType(schema, typeName, declarations);
      return { provider, typeName };
    },
  );
  const providerMapFields = providerClasses
    .map(({ provider, typeName }) => `    ${provider}: ${typeName}`)
    .join("\n");
  const providerUnion = providerClasses
    .map(({ typeName }) => typeName)
    .join(" | ");

  return [
    "# Generated from packages/contracts/src/provider-data.ts. Do not edit.",
    "from __future__ import annotations",
    "",
    "from typing import TypeAlias, TypedDict",
    "",
    ...declarations,
    "",
    `class ProviderDataByProvider(TypedDict):\n${providerMapFields}`,
    "",
    `ProviderData: TypeAlias = ${providerUnion}`,
    "",
  ].join("\n");
};

const pythonResponseTypeDefinitions = (): string => {
  const providerClasses = Object.keys(providerDataSchemas).map((provider) => ({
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
    "# Generated from packages/contracts/src/provider-data.ts. Do not edit.",
    "from typing import Literal, TypeAlias",
    "",
    "from contracts.metadata_fields import MetadataResponseFields",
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
    responseTypesPath,
    formatPython(pythonResponseTypesPath, pythonResponseTypeDefinitions()),
  ],
] as const;
const checkOnly = process.argv.includes("--check");

for (const [path, expected] of outputs) {
  if (checkOnly) {
    const actual = await readFile(path, "utf8").catch(() => null);
    if (actual !== expected) {
      throw new Error(
        `${path} is stale; run bun run sync:provider-data-contract.`,
      );
    }
  } else {
    await writeFile(path, expected);
  }
}
