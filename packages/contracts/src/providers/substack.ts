import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import {
  integer,
  string,
  substackAuthorSchema,
  substackFeedItemSchema,
  substackPublicationSchema,
} from "./shared";

export const substackProvider = {
  targetRules: {
    provider: "substack",
    hosts: ["*.substack.com", "substack.com"],
    hostParam: "publication",
    targets: [
      {
        target: "post",
        matchAny: false,
        rules: [
          {
            pathPattern: "/p/([^/]+)/?",
            captureNames: ["post_slug"],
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
        target: "subscribe",
        matchAny: false,
        rules: [
          {
            pathPattern: "/subscribe/?",
            captureNames: [],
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
        target: "feed",
        matchAny: false,
        rules: [
          {
            pathPattern: "/feed/?",
            captureNames: [],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: true,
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
            requiresHostParam: false,
            hostPatterns: ["substack.com"],
            staticParams: {},
          },
        ],
      },
      {
        target: "publication",
        matchAny: false,
        rules: [
          {
            pathPattern: "/?",
            captureNames: [],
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
      profile_image_url: string,
      audience: string,
      authors: Type.Optional(Type.Array(substackAuthorSchema)),
      display_name: string,
      feed_url: string,
      handle: string,
      item_count: integer,
      items: Type.Optional(Type.Array(substackFeedItemSchema)),
      name: string,
      permalink: string,
      post_id: string,
      post_type: string,
      profile_url: string,
      publication_description: string,
      publication_image_url: string,
      publication_name: string,
      publication_url: string,
      publications: Type.Optional(Type.Array(substackPublicationSchema)),
      published_at: string,
      slug: string,
      subscribe_url: string,
      subtitle: string,
    },
    { additionalProperties: false },
  ),
  look: {},
} as const satisfies ProviderDefinition;
