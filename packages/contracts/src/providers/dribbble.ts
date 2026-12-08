import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { string } from "./shared";

export const dribbbleProvider = {
  targetRules: {
    provider: "dribbble",
    hosts: ["dribbble.com", "www.dribbble.com"],
    hostParam: null,
    targets: [
      {
        target: "shot",
        matchAny: false,
        rules: [
          {
            pathPattern: "/shots/([^/-]+)-([^/]+)/?",
            captureNames: ["shot_id", "slug"],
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
            pathPattern: "/([^/]+)/?",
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
  providerDataSchema: Type.Object(
    {
      author_name: string,
      bio: string,
      display_name: string,
      image_url: string,
      profile_image_url: string,
      published_at: string,
      shot_id: string,
      title: string,
      username: string,
    },
    { additionalProperties: false },
  ),
} as const satisfies ProviderDefinition;
