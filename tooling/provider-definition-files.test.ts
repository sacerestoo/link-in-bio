import { describe, expect, it } from "vite-plus/test";
import { findProviderDefinitionRegistryIssues } from "./provider-definition-files";

describe("provider definition registry", () => {
  it("reports provider files missing from the registry and registry entries without files", () => {
    expect(
      findProviderDefinitionRegistryIssues(
        ["generic", "youtube", "tiktok"],
        [
          "generic.ts",
          "index.ts",
          "definition.ts",
          "shared.ts",
          "youtube.ts",
          "x.ts",
        ],
      ),
    ).toEqual({
      duplicateProviderIds: [],
      missingFiles: ["tiktok.ts"],
      unregisteredFiles: ["x.ts"],
    });
  });

  it("reports duplicate provider IDs", () => {
    expect(
      findProviderDefinitionRegistryIssues(
        ["generic", "youtube", "youtube"],
        ["generic.ts", "youtube.ts"],
      ).duplicateProviderIds,
    ).toEqual(["youtube"]);
  });
});
