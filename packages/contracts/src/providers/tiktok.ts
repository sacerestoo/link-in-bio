import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { boolean, integer, number, string } from "./shared";

const providerDataSchema = Type.Object(
  {
    channel_id: string,
    comment_count: integer,
    description: string,
    display_name: string,
    duration: number,
    following_count: integer,
    heart_count: integer,
    like_count: integer,
    private_account: boolean,
    share_count: integer,
    thumbnail_url: string,
    timestamp: number,
    title: string,
    upload_date: string,
    user_id: string,
    verified: boolean,
    video_count: integer,
    avatar_url: string,
    bio: string,
    follower_count: integer,
    username: string,
    video_id: string,
    view_count: integer,
  },
  { additionalProperties: false },
);

export const tiktokProvider = {
  targetRules: {
    provider: "tiktok",
    hosts: ["tiktok.com", "www.tiktok.com", "m.tiktok.com"],
    hostParam: null,
    targets: [
      {
        target: "video",
        matchAny: false,
        rules: [
          {
            pathPattern: "/@([^/]+)/video/([^/]+)/?",
            captureNames: ["handle", "video_id"],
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
            pathPattern: "/@([^/]+)/?",
            captureNames: ["handle"],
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
