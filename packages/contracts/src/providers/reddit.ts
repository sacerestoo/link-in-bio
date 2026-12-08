import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { integer, string } from "./shared";

export const redditProvider = {
  targetRules: {
    provider: "reddit",
    hosts: ["reddit.com", "www.reddit.com", "old.reddit.com"],
    hostParam: null,
    targets: [
      {
        target: "post",
        matchAny: false,
        rules: [
          {
            pathPattern: "/r/([^/]+)/comments/([^/]+)(?:/[^/]+)?/?",
            captureNames: ["subreddit", "post_id"],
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
        target: "subreddit",
        matchAny: false,
        rules: [
          {
            pathPattern: "/r/([^/]+)/?",
            captureNames: ["subreddit"],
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
        target: "user",
        matchAny: false,
        rules: [
          {
            pathPattern: "/(?:user|u)/([^/]+)/?",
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
      author_url: string,
      permalink: string,
      subreddit: string,
      author_name: string,
      embed_html: string,
      height: integer,
      post_id: string,
      thumbnail_url: string,
      title: string,
      width: integer,
    },
    { additionalProperties: false },
  ),
  look: {
    card: "#fff2ed",
    action: { label: "Join", bg: "#ff4500", text: "#ffffff" },
  },
} as const satisfies ProviderDefinition;
