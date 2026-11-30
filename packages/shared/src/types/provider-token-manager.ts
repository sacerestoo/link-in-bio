export interface ProviderAccessToken {
  accessToken: string;
  clientId?: string;
}

export interface ProviderTokenManager {
  getAccessToken(provider: string): Promise<ProviderAccessToken>;
  invalidateAccessToken(
    provider: string,
    staleAccessToken: string,
  ): Promise<void>;
  markReauthenticationRequired(
    provider: string,
    staleAccessToken: string,
  ): Promise<void>;
}
