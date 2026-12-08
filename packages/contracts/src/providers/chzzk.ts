import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { boolean, integer, string } from "./shared";

export const chzzkProvider = {
  targetRules: {
    provider: "chzzk",
    hosts: ["chzzk.naver.com"],
    hostParam: null,
    targets: [
      {
        target: "channel",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/?",
            captureNames: ["channel_id"],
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
      channel_id: string,
      channel_image_url: string,
      channel_name: string,
      follower_count: integer,
      verified_mark: boolean,
    },
    { additionalProperties: false },
  ),
} as const satisfies ProviderDefinition;
