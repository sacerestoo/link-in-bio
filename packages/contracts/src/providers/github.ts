import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { boolean, integer, string } from "./shared";

const providerDataSchema = Type.Object(
  {
    account_type: string,
    followers: integer,
    fork_count: integer,
    full_name: string,
    github_contribution_graph: string,
    name: string,
    owner: string,
    public_members: integer,
    public_repos: integer,
    pushed_at: string,
    star_count: integer,
    username: string,
    uses_custom_open_graph_image: boolean,
  },
  { additionalProperties: false },
);

export const githubProvider = {
  targetRules: {
    provider: "github",
    hosts: ["github.com", "www.github.com"],
    hostParam: null,
    targets: [
      {
        target: "repository",
        matchAny: false,
        rules: [
          {
            pathPattern:
              "/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)/([^/]+)/?",
            captureNames: ["owner", "repository"],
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
            pathPattern: "/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)/?",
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
    card: "#ffffff",
    targets: {
      profile: {
        stat: { field: "followers" },
        graph: "github_contribution_graph",
      },
      repository: { stat: { field: "star_count" } },
    },
  }),
} as const satisfies ProviderDefinition;
