import { Type } from "typebox";
import type { ProviderDefinition } from "./definition";
import { boolean, integer, string } from "./shared";

export const buyMeACoffeeProvider = {
  targetRules: {
    provider: "buy_me_a_coffee",
    hosts: ["buymeacoffee.com", "www.buymeacoffee.com"],
    hostParam: null,
    targets: [
      {
        target: "creator",
        matchAny: false,
        rules: [
          {
            pathPattern: "/([^/]+)/?",
            captureNames: ["creator"],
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
      creator_handle: string,
      display_name: string,
      profile_image_url: string,
      support_url: string,
      supporter_count: integer,
      supporter_count_approximate: boolean,
      supporter_count_text: string,
      tagline: string,
    },
    { additionalProperties: false },
  ),
  look: {
    card: "#fffbe5",
    action: { label: "Support", bg: "#ffdd00", text: "#000000" },
  },
} as const satisfies ProviderDefinition;
