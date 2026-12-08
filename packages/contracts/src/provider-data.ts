import { Value } from "typebox/value";
import {
  providerDataSchemas,
  type ProviderData,
  type ProviderDataByProvider,
  type ProviderId,
} from "./providers";

export { providerDataSchemas };
export type { ProviderData, ProviderDataByProvider, ProviderId };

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
