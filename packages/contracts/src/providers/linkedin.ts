import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { integer, string } from "./shared";

const providerDataSchema = Type.Object(
  {
    bio: string,
    company_name: string,
    description: string,
    followers_count: integer,
    full_name: string,
    headline: string,
    location: string,
    logo_url: string,
    organization_slug: string,
    person_slug: string,
    profile_image_url: string,
    website_url: string,
  },
  { additionalProperties: false },
);

export const linkedinProvider = {
  targetRules: {
    provider: "linkedin",
    hosts: ["linkedin.com", "www.linkedin.com"],
    hostParam: null,
    targets: [
      {
        target: "profile",
        matchAny: false,
        rules: [
          {
            pathPattern: "/in/([^/]+)/?",
            captureNames: ["person_slug"],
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
        target: "company",
        matchAny: false,
        rules: [
          {
            pathPattern: "/company/([^/]+)/?",
            captureNames: ["organization_slug"],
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
    card: "#f0f7ff",
    action: { label: "Connect", bg: "#0a66c2", text: "#ffffff" },
    stat: { field: "followers_count" },
  }),
} as const satisfies ProviderDefinition;
