import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { integer, string } from "./shared";

const providerDataSchema = Type.Object(
  {
    display_name: string,
    follower_count: integer,
    image_url: string,
    login: string,
    thumbnail_url: string,
    user_id: string,
    user_login: string,
    video_id: string,
    view_count: integer,
  },
  { additionalProperties: false },
);

export const twitchProvider = {
  targetRules: {
    provider: "twitch",
    hosts: ["twitch.tv", "www.twitch.tv"],
    hostParam: null,
    targets: [
      {
        target: "video",
        matchAny: false,
        rules: [
          {
            pathPattern: "/videos/([^/]+)/?",
            captureNames: ["video_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
        ],
      },
      {
        target: "profile",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/?",
            captureNames: ["login"],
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
    card: "#f7f2ff",
    action: { label: "Watch", bg: "#9146ff", text: "#ffffff" },
    stat: { field: "follower_count" },
  }),
} as const satisfies ProviderDefinition;
