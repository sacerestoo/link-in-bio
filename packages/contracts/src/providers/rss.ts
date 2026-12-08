import type { ProviderDefinition } from "./definition";
import { emptyProviderDataSchema } from "./shared";

export const rssProvider = {
  targetRules: {
    provider: "rss",
    hosts: ["*"],
    hostParam: null,
    targets: [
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
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
          {
            pathPattern: "/rss/?",
            captureNames: [],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
          {
            pathPattern: "/.+\\.xml/?",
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
    defaultTarget: null,
  },
  providerDataSchema: emptyProviderDataSchema,
  look: {},
} as const satisfies ProviderDefinition;
