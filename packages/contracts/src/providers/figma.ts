import type { ProviderDefinition } from "./definition";
import { emptyProviderDataSchema } from "./shared";

export const figmaProvider = {
  targetRules: {
    provider: "figma",
    hosts: ["figma.com", "www.figma.com", "figma.site", "*.figma.site"],
    hostParam: null,
    targets: [
      {
        target: "community_file",
        matchAny: false,
        rules: [
          {
            pathPattern: "/community/file/([^/]+)/([^/]+)/?",
            captureNames: ["file_id", "slug"],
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
        target: "design",
        matchAny: false,
        rules: [
          {
            pathPattern: "/design/([^/]+)/([^/]+)/?",
            captureNames: ["file_id", "file_name"],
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
        target: "file",
        matchAny: false,
        rules: [
          {
            pathPattern: "/file/([^/]+)/([^/]+)/?",
            captureNames: ["file_id", "file_name"],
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
        target: "proto",
        matchAny: false,
        rules: [
          {
            pathPattern: "/proto/([^/]+)/([^/]+)/?",
            captureNames: ["file_id", "file_name"],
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
            pathPattern: "/@([^/]+)/?",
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
      {
        target: "team",
        matchAny: false,
        rules: [
          {
            pathPattern: "/team/([^/]+)/([^/]+)/?",
            captureNames: ["team_id", "team_name"],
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
  providerDataSchema: emptyProviderDataSchema,
  look: {
    card: "#ffffff",
    action: { label: "Open", bg: "#1769ff", text: "#ffffff" },
  },
} as const satisfies ProviderDefinition;
