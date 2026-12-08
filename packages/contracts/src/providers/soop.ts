import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { integer, string } from "./shared";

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
  providerDataSchema: Type.Object(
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
  ),
} as const satisfies ProviderDefinition;
