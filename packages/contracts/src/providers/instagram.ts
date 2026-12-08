import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { boolean, integer, string, instagramRecentPostSchema } from "./shared";

const providerDataSchema = Type.Object(
  {
    comment_count_approximate: boolean,
    follower_count_approximate: boolean,
    like_count_approximate: boolean,
    post_count_approximate: boolean,
    caption: string,
    comment_count: integer,
    follower_count: integer,
    following_count: integer,
    like_count: integer,
    post_count: integer,
    recent_posts: Type.Optional(Type.Array(instagramRecentPostSchema)),
    shortcode: string,
    username: string,
  },
  { additionalProperties: false },
);

export const instagramProvider = {
  targetRules: {
    provider: "instagram",
    hosts: ["instagram.com", "www.instagram.com"],
    hostParam: null,
    targets: [
      {
        target: "post",
        matchAny: false,
        rules: [
          {
            pathPattern: "/p/([A-Za-z0-9_-]+)/?",
            captureNames: ["shortcode"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
          {
            pathPattern: "/[A-Za-z0-9._]{1,30}/p/([A-Za-z0-9_-]+)/?",
            captureNames: ["shortcode"],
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
            pathPattern: "/([A-Za-z0-9._]{1,30})/?",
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
    action: { label: "Follow", bg: "#3797f0", text: "#ffffff" },
    targets: {
      profile: {
        stat: { field: "follower_count" },
        images: { field: "recent_posts", pick: "thumbnail_url", isGrid: true },
        locked: true,
      },
    },
  }),
} as const satisfies ProviderDefinition;
