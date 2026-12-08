import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { integer, string } from "./shared";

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
  providerDataSchema: Type.Object(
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
  ),
} as const satisfies ProviderDefinition;
