import type { TSchema } from "typebox";
import type { AnyProviderLook } from "./look-types";

type PathRule = {
  pathPattern: string;
  captureNames: readonly string[];
  queryParameter: string | null;
  queryParameterName: string | null;
  queryParameterPattern: string | null;
  requiresHostParam: boolean | null;
  hostPatterns: readonly string[];
  staticParams: Readonly<Record<string, string>>;
};

type TargetRule = {
  target: string;
  matchAny: boolean;
  rules: readonly PathRule[];
};

export type ProviderDefinition = {
  targetRules: {
    provider: string;
    hosts: readonly string[];
    hostParam: string | null;
    targets: readonly TargetRule[];
    defaultTarget: string | null;
  };
  providerDataSchema: TSchema;
  look: AnyProviderLook;
};
