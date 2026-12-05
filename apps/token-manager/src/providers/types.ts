import type { ProviderAccessToken } from "@foundly/shared/types/provider-token-manager";

export type ProviderTokenFailureStatus = "refresh_failed" | "reauth_required";

export interface ProviderTokenGrant {
  access: ProviderAccessToken;
  expiresAt: number;
}

export interface ProviderTokenCredentials {
  credentialFingerprint: string;
  issueToken(): Promise<ProviderTokenGrant>;
}

export interface ProviderTokenAdapter {
  provider: string;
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
