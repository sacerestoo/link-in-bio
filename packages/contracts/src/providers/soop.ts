import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { integer, string } from "./shared";

const providerDataSchema = Type.Object(
  {
    favorite_count: integer,
    profile_image: string,
    profile_text: string,
    station_name: string,
    station_no: string,
    station_title: string,
    user_id: string,
    user_name: string,
  },
  { additionalProperties: false },
);

export const soopProvider = {
  targetRules: {
    provider: "soop",
    hosts: ["sooplive.com", "www.sooplive.com"],
    hostParam: null,
    targets: [
      {
        target: "channel",
        matchAny: false,
        rules: [
          {
            pathPattern: "/station/([^/]+)/?",
            captureNames: ["user_id"],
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
  providerDataSchema,
  look: defineLook(providerDataSchema, {
    card: "#f4f6fb",
    action: { label: "Watch", bg: "#1c44ab", text: "#ffffff" },
    stat: { field: "favorite_count" },
  }),
} as const satisfies ProviderDefinition;
