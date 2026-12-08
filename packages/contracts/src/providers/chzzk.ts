import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { boolean, integer, string } from "./shared";

const providerDataSchema = Type.Object(
  {
    channel_id: string,
    channel_image_url: string,
    channel_name: string,
    follower_count: integer,
    verified_mark: boolean,
  },
  { additionalProperties: false },
);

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
  providerDataSchema,
  look: defineLook(providerDataSchema, {
    card: "#ffffff",
    action: { label: "Watch", bg: "#000000", text: "#ffffff" },
    stat: { field: "follower_count" },
  }),
} as const satisfies ProviderDefinition;
