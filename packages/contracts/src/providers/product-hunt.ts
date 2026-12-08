import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import {
  nullableBoolean,
  nullableInteger,
  nullableNumber,
  nullableString,
  productHuntMakerSchema,
  productHuntThumbnailSchema,
} from "./shared";

const providerDataSchema = Type.Object(
  {
    comments_count: nullableInteger,
    created_at: nullableString,
    description: nullableString,
    followers_count: nullableInteger,
    following_count: nullableInteger,
    headline: nullableString,
    id: nullableString,
    is_maker: nullableBoolean,
    makers: Type.Optional(
      Type.Union([Type.Array(productHuntMakerSchema), Type.Null()]),
    ),
    name: nullableString,
    profile_image: nullableString,
    reviews_count: nullableInteger,
    reviews_rating: nullableNumber,
    slug: nullableString,
    tagline: nullableString,
    thumbnail: Type.Optional(
      Type.Union([productHuntThumbnailSchema, Type.Null()]),
    ),
    twitter_username: nullableString,
    url: nullableString,
    username: nullableString,
    votes_count: nullableInteger,
    website: nullableString,
    website_url: nullableString,
  },
  { additionalProperties: false },
);

export const productHuntProvider = {
  targetRules: {
    provider: "product_hunt",
    hosts: ["producthunt.com", "www.producthunt.com"],
    hostParam: null,
    targets: [
      {
        target: "product",
        matchAny: false,
        rules: [
          {
            pathPattern:
              "/(?:products|posts)/([^/]+)(?:/(?:launches|reviews|prelaunch))?/?",
            captureNames: ["slug"],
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
        target: "maker",
        matchAny: false,
        rules: [
          {
            pathPattern: "/@([^/]+)/?",
            captureNames: ["username"],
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
    card: "#fff4f0",
    action: {
      label: "Upvote",
      icon: "upvote",
      labelNoStat: "View",
      bg: "#da552f",
      text: "#ffffff",
    },
    stat: { field: "votes_count" },
  }),
} as const satisfies ProviderDefinition;
