import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { integer, string, stringArray } from "./shared";

const providerDataSchema = Type.Object(
  {
    category_id: string,
    comment_count: integer,
    like_count: integer,
    published_at: string,
    video_count: integer,
    channel_id: string,
    channel_image_url: string,
    channel_title: string,
    recent_video_thumbnail_urls: stringArray,
    subscriber_count: integer,
    view_count: integer,
    video_id: string,
  },
  { additionalProperties: false },
);

export const youtubeProvider = {
  targetRules: {
    provider: "youtube",
    hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
    hostParam: null,
    targets: [
      {
        target: "channel",
        matchAny: false,
        rules: [
          {
            pathPattern: "/@([^/]+)/?",
            captureNames: ["handle"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["youtube.com", "www.youtube.com", "m.youtube.com"],
            staticParams: {},
          },
          {
            pathPattern: "/channel/([^/]+)/?",
            captureNames: ["channel_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["youtube.com", "www.youtube.com", "m.youtube.com"],
            staticParams: {},
          },
          {
            pathPattern: "/user/([^/]+)/?",
            captureNames: ["username"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["youtube.com", "www.youtube.com", "m.youtube.com"],
            staticParams: {},
          },
        ],
      },
      {
        target: "video",
        matchAny: false,
        rules: [
          {
            pathPattern: "/watch/?",
            captureNames: [],
            queryParameter: "v",
            queryParameterName: "video_id",
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["youtube.com", "www.youtube.com", "m.youtube.com"],
            staticParams: {},
          },
          {
            pathPattern: "/(?:shorts|embed|live)/([^/]+)/?",
            captureNames: ["video_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["youtube.com", "www.youtube.com", "m.youtube.com"],
            staticParams: {},
          },
          {
            pathPattern: "/([^/]+)/?",
            captureNames: ["video_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["youtu.be"],
            staticParams: {},
          },
        ],
      },
    ],
    defaultTarget: "webpage",
  },
  providerDataSchema,
  look: defineLook(providerDataSchema, {
    card: "#fff2f5",
    action: { label: "Watch", bg: "#ff0033", text: "#ffffff" },
    targets: {
      channel: {
        stat: { field: "subscriber_count" },
        images: { field: "recent_video_thumbnail_urls", isGrid: true },
        locked: true,
      },
    },
  }),
} as const satisfies ProviderDefinition;
