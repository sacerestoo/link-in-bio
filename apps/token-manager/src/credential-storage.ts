import { DurableObject } from "cloudflare:workers";
import type {
  ProviderTokenAdapter,
  ProviderTokenFailureStatus,
} from "./providers/types";
import { readTokenManagerEnv, type TokenManagerBindings } from "./env";
import { decryptToken, encryptToken } from "./token-crypto";

export type TokenStatus = "active" | ProviderTokenFailureStatus;

export interface StoredCredential {
  provider: string;
  ciphertext?: number[];
  iv?: number[];
  credentialFingerprint: string;
  expiresAt: number | null;
  status: TokenStatus;
  lastRefreshedAt: number | null;
  updatedAt: number;
}

interface CachedCredential {
  stored: StoredCredential;
  accessToken: string;
}

export interface StoredCredentialSnapshot {
  credential: StoredCredential | undefined;
  version: number;
}

export interface CurrentCredential extends StoredCredentialSnapshot {
  credential: StoredCredential;
  accessToken: string;
}

const storageKey = "provider-credential";
const minimumAlarmDelayMs = 1_000;

export class TokenManagerStorage extends DurableObject<TokenManagerBindings> {
  protected mem: CachedCredential | undefined;
  protected memoryVersion = 0;

  private get settings() {
    return readTokenManagerEnv(this.env);
  }

  protected async storeToken(
    adapter: ProviderTokenAdapter,
    accessToken: string,
    expiresAt: number | null,
    credentialFingerprint: string,
  ): Promise<void> {
    const encrypted = await encryptToken(this.encryptionSecret(), accessToken);
    const now = Date.now();
    const stored: StoredCredential = {
      provider: adapter.provider,
      ...encrypted,
      credentialFingerprint,
      expiresAt,
      status: "active",
      lastRefreshedAt: now,
      updatedAt: now,
    };

    this.clearMemory();
    await this.ctx.storage.put<StoredCredential>(storageKey, stored);
    this.memoryVersion += 1;
    this.cacheCredential(stored, accessToken);
    await this.scheduleRefreshAlarm(adapter, stored);
  }

  protected async saveStatus(
    provider: string,
    previous: StoredCredential | undefined,
    status: TokenStatus,
    credentialFingerprint: string | null,
  ): Promise<void> {
    if (status === "reauth_required") {
      // eslint-disable-next-line no-warning-comments -- Alerting is deferred by request.
      // TODO: Notify an administrator when a provider needs reauthentication.
    }

    const stored: StoredCredential = {
      provider,
      ...(previous?.ciphertext ? { ciphertext: previous.ciphertext } : {}),
      ...(previous?.iv ? { iv: previous.iv } : {}),
      credentialFingerprint:
        credentialFingerprint ?? previous?.credentialFingerprint ?? "",
      expiresAt: previous?.expiresAt ?? null,
      status,
      lastRefreshedAt: previous?.lastRefreshedAt ?? null,
      updatedAt: Date.now(),
    };

    this.clearMemory();
    await this.ctx.storage.put<StoredCredential>(storageKey, stored);
    this.memoryVersion += 1;
    if (status === "reauth_required") await this.clearRefreshAlarm(provider);
  }

  protected async deleteStoredCredential(): Promise<void> {
    this.clearMemory();
    await this.ctx.storage.delete(storageKey);
    this.memoryVersion += 1;
  }

  protected async readStoredCredential(): Promise<StoredCredentialSnapshot> {
    while (true) {
      const version = this.memoryVersion;
      const credential =
        await this.ctx.storage.get<StoredCredential>(storageKey);
      if (version === this.memoryVersion) return { credential, version };
    }
  }

  protected async readCurrentCredential(
    provider: string,
  ): Promise<CurrentCredential | undefined> {
    const cached = this.mem;
    if (cached?.stored.provider === provider) {
      return {
        credential: cached.stored,
        accessToken: cached.accessToken,
        version: this.memoryVersion,
      };
    }

    while (true) {
      const snapshot = await this.readStoredCredential();
      const credential = snapshot.credential;
      if (
        !credential ||
        credential.provider !== provider ||
        !credential.ciphertext ||
        !credential.iv
      )
        return undefined;

      const accessToken = await this.decryptCredential(credential);
      if (snapshot.version !== this.memoryVersion) continue;
      this.cacheCredential(credential, accessToken);
      return { credential, accessToken, version: this.memoryVersion };
    }
  }

  protected isUsable(
    adapter: ProviderTokenAdapter,
    credential: StoredCredential,
  ): boolean {
    return (
      credential.status === "active" &&
      credential.expiresAt !== null &&
      credential.expiresAt >
        Date.now() + this.refreshWindow(adapter, credential)
    );
  }

  protected refreshWindow(
    adapter: ProviderTokenAdapter,
    credential: StoredCredential,
  ): number {
    if (credential.expiresAt === null || credential.lastRefreshedAt === null)
      return adapter.refreshBeforeMs;

    const lifetimeMs = credential.expiresAt - credential.lastRefreshedAt;
    return Math.min(
      adapter.refreshBeforeMs,
      Math.max(minimumAlarmDelayMs, lifetimeMs / 2),
    );
  }

  protected async scheduleRefreshAlarm(
    adapter: ProviderTokenAdapter,
    credential: StoredCredential,
  ): Promise<void> {
    try {
      if (credential.expiresAt === null) {
        await this.ctx.storage.deleteAlarm();
        return;
      }

      const refreshAt =
        credential.expiresAt - this.refreshWindow(adapter, credential);
      await this.ctx.storage.setAlarm(
        Math.max(Date.now() + minimumAlarmDelayMs, refreshAt),
      );
    } catch {
      console.error("Could not schedule provider token refresh.", {
        provider: adapter.provider,
      });
    }
  }

  protected async clearRefreshAlarm(provider: string): Promise<void> {
    try {
      await this.ctx.storage.deleteAlarm();
    } catch {
      console.error("Could not clear provider token refresh alarm.", {
        provider,
      });
    }
  }

  protected cacheCredential(
    stored: StoredCredential,
    accessToken: string,
  ): void {
    this.memoryVersion += 1;
    this.mem = { stored, accessToken };
  }

  protected clearMemory(): void {
    this.memoryVersion += 1;
    this.mem = undefined;
  }

  protected decryptCredential(credential: StoredCredential): Promise<string> {
    if (!credential.ciphertext || !credential.iv)
      throw new Error("Provider credential is unavailable.");
    return decryptToken(this.encryptionSecret(), {
      ciphertext: credential.ciphertext,
      iv: credential.iv,
    });
  }

  private encryptionSecret(): string {
    const secret = this.settings.TOKEN_ENCRYPTION_KEY;
    if (secret === undefined)
      throw new Error("The token encryption key is not configured.");
    return secret;
  }
}
