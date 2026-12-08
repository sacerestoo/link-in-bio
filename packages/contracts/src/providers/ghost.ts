import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import {
  boolean,
  ghostAuthorSchema,
  integer,
  string,
  stringArray,
} from "./shared";

export const ghostProvider = {
  targetRules: {
    provider: "ghost",
    hosts: ["*.ghost.io"],
    hostParam: "publication",
    targets: [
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
      {
        target: "post",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/?",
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
    ],
    defaultTarget: "webpage",
  },
  providerDataSchema: Type.Object(
    {
      favicon_url: string,
      author_name: string,
      author_url: string,
      authors: Type.Optional(Type.Array(ghostAuthorSchema)),
      canonical_url: string,
      content_api_used: boolean,
      content_html: string,
      cover_image_url: string,
      excerpt: string,
      feature_image_url: string,
      generator: string,
      logo_url: string,
      name: string,
      post_slug: string,
      publication_description: string,
      publication_name: string,
      publication_url: string,
      published_at: string,
      publisher_name: string,
      reading_time_minutes: integer,
      rss_url: string,
      tags: stringArray,
      title: string,
      updated_at: string,
      url: string,
    },
    { additionalProperties: false },
  ),
  look: {},
} as const satisfies ProviderDefinition;
