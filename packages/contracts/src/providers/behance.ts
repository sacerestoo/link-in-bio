import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { integer, string, stringArray } from "./shared";

const providerDataSchema = Type.Object(
  {
    avatar_url: string,
    bio: string,
    description: string,
    display_name: string,
    follower_count: integer,
    image_urls: stringArray,
    location: string,
    modified_at: string,
    occupation: string,
    owner_name: string,
    owner_url: string,
    profile_url: string,
    project_count: integer,
    project_id: string,
    project_title: string,
    project_url: string,
    published_at: string,
    tags: stringArray,
    username: string,
  },
  { additionalProperties: false },
);

export const behanceProvider = {
  targetRules: {
    provider: "behance",
    hosts: ["behance.net", "www.behance.net"],
    hostParam: null,
    targets: [
      {
        target: "project",
        matchAny: false,
        rules: [
          {
            pathPattern: "/gallery/([^/]+)/([^/]+)/?",
            captureNames: ["project_id", "slug"],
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
  providerDataSchema,
  look: defineLook(providerDataSchema, {
    action: { label: "Follow", bg: "#1769ff", text: "#ffffff" },
    targets: {
      profile: { stat: { field: "follower_count" } },
      project: { action: { label: "View", bg: "#1769ff", text: "#ffffff" } },
    },
  }),
} as const satisfies ProviderDefinition;
