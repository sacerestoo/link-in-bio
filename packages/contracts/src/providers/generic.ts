import type { ProviderDefinition } from "./definition";
import { emptyProviderDataSchema } from "./shared";

export const genericProvider = {
  targetRules: {
    provider: "generic",
    hosts: ["*"],
    hostParam: null,
    targets: [
      {
        target: "webpage",
        matchAny: true,
        rules: [],
      },
    ],
    defaultTarget: null,
  },
  providerDataSchema: emptyProviderDataSchema,
  look: {},
} as const satisfies ProviderDefinition;
