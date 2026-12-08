import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { boolean, integer, string } from "./shared";

export const koFiProvider = {
  targetRules: {
    provider: "ko_fi",
    hosts: ["ko-fi.com", "www.ko-fi.com"],
    hostParam: null,
    targets: [
      {
        target: "creator",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/?",
            captureNames: ["creator"],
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
      bio: string,
      creator_handle: string,
      display_name: string,
      profile_image_url: string,
      support_url: string,
      supporter_count: integer,
      supporter_count_approximate: boolean,
      supporter_count_text: string,
    },
    { additionalProperties: false },
  ),
} as const satisfies ProviderDefinition;
