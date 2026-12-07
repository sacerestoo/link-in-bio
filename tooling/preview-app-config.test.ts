import { expect, test } from "vite-plus/test";
import { previewAppConfig } from "./preview-app-config";

test("isolates Scrapper auth on the API Worker and public Mapbox on the web", () => {
  const config = previewAppConfig({
    SCRAPPER_PREVIEW_URL:
      "https://scrapper-example-kinmongsang.vercel.app/api/metadata",
    SCRAPPER_PREVIEW_API_TOKEN: "preview-only",
    PREVIEW_MAPBOX_PUBLIC_TOKEN: "pk.public-data",
  });
  expect(config.apiVars.SCRAPPER_API_URL).toContain(".vercel.app/api/metadata");
  expect(config.apiSecrets).toEqual({ SCRAPPER_API_TOKEN: "preview-only" });
  expect(config.webVars).toEqual({
    VITE_MAPBOX_ACCESS_TOKEN: "pk.public-data",
  });
});

test("rejects a production or moving alias and non-public Mapbox credentials", () => {
  for (const host of [
    "scrapper.foundly.cc",
    "scrapper-git-dev-kinmongsang.vercel.app",
  ]) {
    expect(() =>
      previewAppConfig({
        SCRAPPER_PREVIEW_URL: `https://${host}/api/metadata`,
        SCRAPPER_PREVIEW_API_TOKEN: "preview-only",
      }),
    ).toThrow("pinned");
  }
  expect(() =>
    previewAppConfig({ PREVIEW_MAPBOX_PUBLIC_TOKEN: "sk.secret" }),
  ).toThrow("public pk");
});
