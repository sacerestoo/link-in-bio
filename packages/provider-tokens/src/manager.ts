import type { ProviderAccessToken } from "@grabbin/shared/types/provider-token-manager";
import type { ProviderTokenAdapter } from "./types";
import { ProviderTokenError } from "./errors";

export class ProviderTokenManager {
  private readonly providers: ReadonlyMap<string, ProviderTokenAdapter>;

  constructor(providers: readonly ProviderTokenAdapter[]) {
    const registeredProviders = new Map<string, ProviderTokenAdapter>();
    for (const provider of providers) {
      if (registeredProviders.has(provider.provider))
        throw new Error(
          `Provider token adapter is already registered: ${provider.provider}.`,
        );
      registeredProviders.set(provider.provider, provider);
    }
    this.providers = registeredProviders;
  }

  hasProvider(provider: string): boolean {
    return this.providers.has(provider);
  }

  getAccessToken(provider: string): Promise<ProviderAccessToken> {
    return this.getProvider(provider).getAccessToken();
  }

  invalidateAccessToken(
    provider: string,
    staleAccessToken: string,
  ): Promise<void> {
    return this.getProvider(provider).invalidateAccessToken(staleAccessToken);
  }

  markReauthenticationRequired(
    provider: string,
    staleAccessToken: string,
  ): Promise<void> {
    return this.getProvider(provider).markReauthenticationRequired(
      staleAccessToken,
    );
  }

  private getProvider(provider: string): ProviderTokenAdapter {
    const tokenProvider = this.providers.get(provider);
    if (tokenProvider === undefined)
      throw new ProviderTokenError(
        "refresh_failed",
        "Provider token management is unavailable.",
      );
    return tokenProvider;
  }
}
