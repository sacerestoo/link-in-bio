import type { ProviderAccessToken } from "@grabbin/shared/types/provider-token-manager";

export type ProviderTokenStatus =
  | "active"
  | "refresh_failed"
  | "reauth_required";

export interface StoredProviderToken {
  provider: string;
  tokenCiphertext: string | null;
  initializationVector: string | null;
  credentialFingerprint: string;
  tokenFingerprint: string | null;
  expiresAt: Date | null;
  status: ProviderTokenStatus;
  lastRefreshedAt: Date | null;
  updatedAt: Date;
}

export type ProviderTokenValues = Omit<StoredProviderToken, "updatedAt">;

export interface ProviderTokenCredentials {
  credentialFingerprint: string;
  clientId?: string;
}

export interface ProviderTokenGrant {
  accessToken: string;
  expiresAt: Date;
}

export interface ProviderTokenTransaction {
  find(): Promise<StoredProviderToken | undefined>;
  save(values: ProviderTokenValues): Promise<void>;
  deleteIfCurrent(tokenFingerprint: string): Promise<void>;
  markReauthenticationRequiredIfCurrent(
    tokenFingerprint: string,
  ): Promise<void>;
}

export interface ProviderTokenStorage {
  withLock<T>(
    provider: string,
    onLocked: (transaction: ProviderTokenTransaction) => Promise<T>,
  ): Promise<T>;
}

export interface ProviderTokenAdapter {
  readonly provider: string;
  getAccessToken(): Promise<ProviderAccessToken>;
  invalidateAccessToken(staleAccessToken: string): Promise<void>;
  markReauthenticationRequired(staleAccessToken: string): Promise<void>;
}
