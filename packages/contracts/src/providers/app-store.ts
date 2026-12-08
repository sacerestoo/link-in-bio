import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { integer, number, string, stringArray } from "./shared";

export const appStoreProvider = {
  targetRules: {
    provider: "app_store",
    hosts: ["apps.apple.com"],
    hostParam: null,
    targets: [
      {
        target: "app",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([a-z]{2}(?:-[a-z]{2})?)/app/([^/]+)/id(\\d+)/?",
            captureNames: ["country", "slug", "app_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
        ],
      },
    ],
    defaultTarget: "webpage",
  },
  providerDataSchema: Type.Object(
    {
      app_id: integer,
      app_name: string,
      bundle_id: string,
      category: string,
      content_rating: string,
      currency: string,
      current_version_release_date: string,
      developer_name: string,
      developer_url: string,
      ipad_screenshots: stringArray,
      minimum_os_version: string,
      price: Type.Optional(
        Type.Union([Type.Number(), Type.String(), Type.Null()]),
      ),
      price_formatted: string,
      rating: number,
      rating_count: integer,
      release_date: string,
      screenshots: stringArray,
      version: string,
    },
    { additionalProperties: false },
  ),
  look: {
    card: "#eaf4ff",
    action: { label: "Download", bg: "#007aff", text: "#ffffff" },
  },
} as const satisfies ProviderDefinition;
