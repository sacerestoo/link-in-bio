import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { string, stringArray } from "./shared";

export const patreonProvider = {
  targetRules: {
    provider: "patreon",
    hosts: ["patreon.com", "www.patreon.com"],
    hostParam: null,
    targets: [
      {
        target: "post",
        matchAny: false,
        rules: [
          {
            pathPattern: "/posts/([^/]+)/?",
            captureNames: ["post_id"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
          {
            pathPattern: "/([^/]+)/posts/([^/]+)/?",
            captureNames: ["creator_slug", "post_id"],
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
      about: string,
      creator_handle: string,
      creator_name: string,
      creator_url: string,
      description: string,
      image_url: string,
      modified_at: string,
      post_id: string,
      profile_image_url: string,
      published_at: string,
      social_links: stringArray,
      title: string,
    },
    { additionalProperties: false },
  ),
  look: {
    card: "#ffffff",
    action: { label: "Join", bg: "#71a0ff", text: "#ffffff" },
  },
} as const satisfies ProviderDefinition;
