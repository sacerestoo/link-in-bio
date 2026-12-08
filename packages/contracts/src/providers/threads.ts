import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { boolean, integer, string } from "./shared";

const providerDataSchema = Type.Object(
  {
    follower_count: integer,
    follower_count_approximate: boolean,
    like_count: integer,
    permalink: string,
    post_id: string,
    profile_url: string,
    text: string,
    username: string,
  },
  { additionalProperties: false },
);

export const threadsProvider = {
  targetRules: {
    provider: "threads",
    hosts: ["threads.net", "www.threads.net", "threads.com", "www.threads.com"],
    hostParam: null,
    targets: [
      {
        target: "post",
        matchAny: false,
        rules: [
          {
            pathPattern: "/@([A-Za-z0-9._]{1,30})/post/([A-Za-z0-9_-]{1,64})/?",
            captureNames: ["handle", "post_id"],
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
            pathPattern: "/@([A-Za-z0-9._]{1,30})/?",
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
    action: { label: "Follow", bg: "#000000", text: "#ffffff" },
    stat: { field: "follower_count" },
  }),
} as const satisfies ProviderDefinition;
