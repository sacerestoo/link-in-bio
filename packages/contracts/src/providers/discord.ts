import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { defineLook } from "./look-types";
import { integer, string } from "./shared";

const providerDataSchema = Type.Object(
  {
    approximate_member_count: integer,
    approximate_presence_count: integer,
    expires_at: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    guild_banner_url: string,
    guild_description: string,
    guild_icon_url: string,
    guild_name: string,
    invite_code: string,
    invite_url: string,
  },
  { additionalProperties: false },
);

export const discordProvider = {
  targetRules: {
    provider: "discord",
    hosts: ["discord.gg", "www.discord.gg", "discord.com", "www.discord.com"],
    hostParam: null,
    targets: [
      {
        target: "invite",
        matchAny: false,
        rules: [
          {
            pathPattern: "/invite/([^/]+)/?",
            captureNames: ["invite_code"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: [],
            staticParams: {},
          },
          {
            pathPattern: "/([^/]+)/?",
            captureNames: ["invite_code"],
            queryParameter: null,
            queryParameterName: null,
            queryParameterPattern: null,
            requiresHostParam: null,
            hostPatterns: ["discord.gg", "www.discord.gg"],
            staticParams: {},
          },
        ],
      },
    ],
    defaultTarget: "webpage",
  },
  providerDataSchema,
  look: defineLook(providerDataSchema, {
    card: "#f2f3ff",
    action: { label: "Join", bg: "#5865f2", text: "#ffffff" },
    stat: { field: "approximate_member_count" },
  }),
} as const satisfies ProviderDefinition;
