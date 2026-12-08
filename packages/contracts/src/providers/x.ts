import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import {
  boolean,
  integer,
  number,
  string,
  xEntitiesSchema,
  xMediaDetailsSchema,
  xNoteTweetSchema,
  xQuotedTweetSchema,
  xRecentPostSchema,
  xProviderUserSchema,
} from "./shared";

const providerDataSchema = Type.Object(
  {
    created_at: string,
    display_text_range: Type.Optional(Type.Array(Type.Integer())),
    entities: Type.Optional(xEntitiesSchema),
    favorite_count: number,
    conversation_count: number,
    follower_count: integer,
    follower_count_approximate: boolean,
    id_str: string,
    in_reply_to_screen_name: string,
    in_reply_to_status_id_str: string,
    lang: string,
    media_details: Type.Optional(xMediaDetailsSchema),
    note_tweet: Type.Optional(xNoteTweetSchema),
    quoted_tweet: Type.Optional(xQuotedTweetSchema),
    recent_posts: Type.Optional(Type.Array(xRecentPostSchema)),
    text: string,
    user: Type.Optional(xProviderUserSchema),
  },
  { additionalProperties: false },
);

export const xProvider = {
  targetRules: {
    provider: "x",
    hosts: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"],
    hostParam: null,
    targets: [
      {
        target: "tweet",
        matchAny: false,
        rules: [
          {
            pathPattern: "/i/status/(\\d+)/?",
            captureNames: ["tweet_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
          {
            pathPattern: "/([A-Za-z0-9_]+)/status/(\\d+)/?",
            captureNames: ["handle", "tweet_id"],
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
            pathPattern: "/([A-Za-z0-9_]+)/?",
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
    card: "#f7f7f7",
    action: { label: "Follow", bg: "#000000", text: "#ffffff" },
    stat: { field: "follower_count" },
    targets: {
      tweet: {
        images: {
          field: "media_details",
          pick: "media_url_https",
          isGrid: true,
        },
        locked: true,
      },
      profile: {
        images: { field: "recent_posts", pick: "thumbnail_url", isGrid: true },
        locked: true,
      },
    },
  }),
} as const satisfies ProviderDefinition;
