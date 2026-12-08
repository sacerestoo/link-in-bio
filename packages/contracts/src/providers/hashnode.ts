import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { string, stringArray } from "./shared";

export const hashnodeProvider = {
  targetRules: {
    provider: "hashnode",
    hosts: ["*.hashnode.dev", "hashnode.com", "www.hashnode.com"],
    hostParam: "publication",
    targets: [
      {
        target: "profile",
        matchAny: false,
        rules: [
          {
            pathPattern: "/@([^/]+)/?",
            captureNames: ["username"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["hashnode.com", "www.hashnode.com"],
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
      author_name: string,
      author_username: string,
      bio: string,
      description: string,
      display_name: string,
      image_url: string,
      logo_url: string,
      modified_at: string,
      owner_name: string,
      profile_image_url: string,
      profile_url: string,
      publication_name: string,
      publication_url: string,
      published_at: string,
      slug: string,
      social_links: stringArray,
      title: string,
      username: string,
    },
    { additionalProperties: false },
  ),
  look: {},
} as const satisfies ProviderDefinition;
