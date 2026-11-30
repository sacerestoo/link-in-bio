import type { ProviderAccessToken } from "@grabbin/shared/types/provider-token-manager";

export type ProviderTokenFailureStatus = "refresh_failed" | "reauth_required";

export interface ProviderTokenGrant {
  accessToken: string;
  expiresAt: number | null;
}

export interface ProviderTokenCredentials {
  credentialFingerprint: string;
  issueToken(): Promise<ProviderTokenGrant>;
  createAccessToken(accessToken: string): ProviderAccessToken;
}

export interface ProviderTokenAdapter {
  provider: string;
  refreshBeforeMs: number;
  getCredentials(bindings: Readonly<object>): Promise<ProviderTokenCredentials>;
}

export class ProviderTokenError extends Error {
  constructor(
    readonly status: ProviderTokenFailureStatus,
    message: string,
  ) {
    super(message);
    this.name = "ProviderTokenError";
  }
}
