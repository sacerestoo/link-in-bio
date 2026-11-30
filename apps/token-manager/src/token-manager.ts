import type {
  ProviderAccessToken,
  ProviderTokenManager,
} from "@grabbin/shared/types/provider-token-manager";
import {
  TokenManagerStorage,
  type StoredCredential,
} from "./credential-storage";
import { getProviderTokenAdapter } from "./providers/registry";
import {
  ProviderTokenError,
  type ProviderTokenAdapter,
  type ProviderTokenCredentials,
} from "./providers/types";

export class TokenManager
  extends TokenManagerStorage
  implements ProviderTokenManager
{
  private refreshPromise: Promise<ProviderAccessToken> | undefined;

  async getAccessToken(providerValue: string): Promise<ProviderAccessToken> {
    const adapter = getProviderTokenAdapter(providerValue);
    if (!adapter) throw new Error("Provider credentials are not managed.");

    let credentials: ProviderTokenCredentials;
    try {
      credentials = await adapter.getCredentials(this.env);
    } catch (error) {
      if (!(error instanceof ProviderTokenError)) throw error;
      const previous =
        this.mem?.stored.provider === adapter.provider
          ? this.mem.stored
          : (await this.readStoredCredential()).credential;
      await this.saveStatus(adapter.provider, previous, error.status, null);
      throw error;
    }

    let current: StoredCredential | undefined;
    let cachedAccessToken: string | undefined;
    let snapshotVersion: number | undefined;
    const cached = this.mem;
    if (
      cached?.stored.provider === adapter.provider &&
      cached.stored.credentialFingerprint === credentials.credentialFingerprint
    ) {
      current = cached.stored;
      cachedAccessToken = cached.accessToken;
    } else {
      if (cached) this.clearMemory();
      const snapshot = await this.readStoredCredential();
      if (snapshot.version !== this.memoryVersion)
        return this.getAccessToken(providerValue);
      snapshotVersion = snapshot.version;
      current =
        snapshot.credential?.provider === adapter.provider &&
        snapshot.credential.credentialFingerprint ===
          credentials.credentialFingerprint
          ? snapshot.credential
          : undefined;
    }

    if (current?.status === "reauth_required")
      throw new ProviderTokenError(
        "reauth_required",
        "Provider credentials require reauthentication.",
      );

    if (current && this.isUsable(adapter, current)) {
      if (cachedAccessToken !== undefined)
        return credentials.createAccessToken(cachedAccessToken);

      const accessToken = await this.decryptCredential(current);
      if (snapshotVersion !== this.memoryVersion)
        return this.getAccessToken(providerValue);
      this.cacheCredential(current, accessToken);
      await this.scheduleRefreshAlarm(adapter, current);
      return credentials.createAccessToken(accessToken);
    }

    if (this.refreshPromise) return this.refreshPromise;
    const pending = this.issueProviderToken(adapter, credentials, current);
    this.refreshPromise = pending;
    try {
      return await pending;
    } finally {
      if (this.refreshPromise === pending) this.refreshPromise = undefined;
    }
  }

  async alarm(): Promise<void> {
    const { credential } = await this.readStoredCredential();
    if (!credential || credential.status === "reauth_required") return;

    const adapter = getProviderTokenAdapter(credential.provider);
    if (!adapter) return;

    console.warn("Provider token refresh alarm fired.", {
      provider: adapter.provider,
    });
    try {
      await this.getAccessToken(adapter.provider);
    } catch (error) {
      const status =
        error instanceof ProviderTokenError ? error.status : "refresh_failed";
      console.error("Scheduled provider token refresh failed.", {
        provider: adapter.provider,
        status,
      });
      if (status !== "reauth_required") throw error;
    }
  }

  async invalidateAccessToken(
    providerValue: string,
    staleAccessToken: string,
  ): Promise<void> {
    if (providerValue.length === 0 || staleAccessToken.length === 0) return;

    while (true) {
      const current = await this.readCurrentCredential(providerValue);
      if (!current || current.accessToken !== staleAccessToken) return;
      if (current.version !== this.memoryVersion) continue;

      await this.deleteStoredCredential();
      return;
    }
  }

  async markReauthenticationRequired(
    providerValue: string,
    staleAccessToken: string,
  ): Promise<void> {
    if (providerValue.length === 0 || staleAccessToken.length === 0) return;

    while (true) {
      const current = await this.readCurrentCredential(providerValue);
      if (!current || current.accessToken !== staleAccessToken) return;
      if (current.version !== this.memoryVersion) continue;
      await this.saveStatus(
        providerValue,
        current.credential,
        "reauth_required",
        current.credential.credentialFingerprint,
      );
      return;
    }
  }

  private async issueProviderToken(
    adapter: ProviderTokenAdapter,
    credentials: ProviderTokenCredentials,
    previous: StoredCredential | undefined,
  ): Promise<ProviderAccessToken> {
    let grant: Awaited<ReturnType<ProviderTokenCredentials["issueToken"]>>;
    try {
      console.warn("Provider token issuance started.", {
        provider: adapter.provider,
      });
      grant = await credentials.issueToken();
    } catch (error) {
      const tokenError =
        error instanceof ProviderTokenError
          ? error
          : new ProviderTokenError(
              "refresh_failed",
              "Provider token renewal failed.",
            );
      await this.saveStatus(
        adapter.provider,
        previous,
        tokenError.status,
        credentials.credentialFingerprint,
      );
      throw tokenError;
    }

    await this.storeToken(
      adapter,
      grant.accessToken,
      grant.expiresAt,
      credentials.credentialFingerprint,
    );
    return credentials.createAccessToken(grant.accessToken);
  }
}
