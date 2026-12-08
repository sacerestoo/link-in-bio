import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { boolean, integer, string, stringArray } from "./shared";

export const noteProvider = {
  targetRules: {
    provider: "note",
    hosts: ["note.com", "www.note.com"],
    hostParam: null,
    targets: [
      {
        target: "post",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/n/([^/]+)/?",
            captureNames: ["creator", "note_id"],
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
        target: "creator",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/?",
            captureNames: ["creator"],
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
      article_count: integer,
      author_name: string,
      author_username: string,
      bio: string,
      comment_count: integer,
      creator_id: string,
      description: string,
      display_name: string,
      external_links: stringArray,
      follower_count: integer,
      following_count: integer,
      header_image_url: string,
      image_url: string,
      is_official: boolean,
      is_published: boolean,
      note_id: string,
      profile_image_url: string,
      published_at: string,
      slug: string,
      title: string,
      username: string,
    },
    { additionalProperties: false },
  ),
  look: {},
} as const satisfies ProviderDefinition;
