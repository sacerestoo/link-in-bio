import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { integer, string, stringArray, mediumFeedItemSchema } from "./shared";

export const mediumProvider = {
  targetRules: {
    provider: "medium",
    hosts: ["medium.com", "www.medium.com"],
    hostParam: null,
    targets: [
      {
        target: "author",
        matchAny: false,
        rules: [
          {
            pathPattern: "/@([^/]+)/?",
            captureNames: ["author"],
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
        target: "article",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/([^/]+)/?",
            captureNames: ["publication", "article_slug"],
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
        target: "publication",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/?",
            captureNames: ["publication"],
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
      author_name: string,
      author_url: string,
      description: string,
      display_name: string,
      feed_url: string,
      handle: string,
      image_url: string,
      item_count: integer,
      items: Type.Optional(Type.Array(mediumFeedItemSchema)),
      permalink: string,
      publication_description: string,
      publication_image_url: string,
      publication_name: string,
      publication_url: string,
      published_at: string,
      slug: string,
      stories: Type.Optional(Type.Array(mediumFeedItemSchema)),
      story_count: integer,
      summary: string,
      tags: stringArray,
      title: string,
      url: string,
    },
    { additionalProperties: false },
  ),
  look: {
    card: "#ffffff",
    action: { label: "Read", bg: "#000000", text: "#ffffff" },
  },
} as const satisfies ProviderDefinition;
