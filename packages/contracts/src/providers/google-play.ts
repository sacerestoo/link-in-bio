import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { integer, number, string } from "./shared";

export const googlePlayProvider = {
  targetRules: {
    provider: "google_play",
    hosts: ["play.google.com"],
    hostParam: null,
    targets: [
      {
        target: "app",
        matchAny: false,
        rules: [
          {
            pathPattern: "/store/apps/details/?",
            captureNames: [],
            queryParameter: "id",
            queryParameterName: "package_name",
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
      app_name: string,
      category: string,
      content_rating: string,
      developer_name: string,
      developer_url: string,
      operating_system: string,
      package_name: string,
      price: Type.Optional(
        Type.Union([Type.Number(), Type.String(), Type.Null()]),
      ),
      price_currency: string,
      rating: number,
      rating_count: integer,
    },
    { additionalProperties: false },
  ),
  look: {
    card: "#ffffff",
    action: { label: "Get it", bg: "#f6f8fa", text: "#000000", outline: true },
  },
} as const satisfies ProviderDefinition;
