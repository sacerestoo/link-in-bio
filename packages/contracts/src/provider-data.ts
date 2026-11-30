import type { Static } from "typebox";
import { Value } from "typebox/value";
import { providerDataSchemasAH } from "./provider-data/providers-a-h";
import { providerDataSchemasIR } from "./provider-data/providers-i-r";
import { providerDataSchemasSY } from "./provider-data/providers-s-y";

export const providerDataSchemas = {
  ...providerDataSchemasAH,
  ...providerDataSchemasIR,
  ...providerDataSchemasSY,
} as const;

export type ProviderDataByProvider = {
  [Provider in keyof typeof providerDataSchemas]: Static<
    (typeof providerDataSchemas)[Provider]
  >;
};

export type ProviderId = keyof ProviderDataByProvider;
export type ProviderData = ProviderDataByProvider[ProviderId];

export const isProviderId = (provider: string): provider is ProviderId =>
  Object.hasOwn(providerDataSchemas, provider);

export const isProviderData = <Provider extends ProviderId>(
  provider: Provider,
  value: unknown,
): value is ProviderDataByProvider[Provider] =>
  Value.Check(providerDataSchemas[provider], value);

export const isAnyProviderData = (value: unknown): value is ProviderData =>
  Object.keys(providerDataSchemas).some(
    (provider) => isProviderId(provider) && isProviderData(provider, value),
  );

export const parseProviderData = <Provider extends ProviderId>(
  provider: Provider,
  value: unknown,
): ProviderDataByProvider[Provider] => {
  if (!isProviderData(provider, value))
    throw new TypeError(`Invalid provider_data for ${provider}.`);
  return value;
};
