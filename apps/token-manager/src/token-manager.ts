import type {
  ProviderAccessToken,
  ProviderTokenManager,
} from "@foundly/shared/types/provider-token-manager";
import { DurableObject } from "cloudflare:workers";
import * as v from "valibot";
import { readTokenManagerEnv, type TokenManagerBindings } from "./env";
import { getProviderTokenAdapter } from "./providers/registry";
import { ProviderTokenError, type ProviderTokenGrant } from "./providers/types";
import {
  decryptToken,
  encryptToken,
  type EncryptedToken,
} from "./token-crypto";

const minuteMs = 60_000;
const refreshLeadMs = 10 * minuteMs;
const minimumAlarmDelayMs = 1_000;
const firstCooldownMs = minuteMs;
const maximumCooldownMs = 30 * minuteMs;

const tokenKey = "token";
const blockKey = "refresh-block";
// Written by the previous Token Manager; removed on the next successful refresh.
const legacyCredentialKey = "provider-credential";

interface Token {
  provider: string;
  access: ProviderAccessToken;
  issuedAt: number;
  expiresAt: number;
  credentialFingerprint: string;
}

type StoredToken = Omit<Token, "access"> & EncryptedToken;

/** Why refresh must not call the provider right now. */
type RefreshBlock =
  | { reason: "cooldown"; failures: number; until: number }
  | { reason: "reauth_required"; credentialFingerprint: string };

const accessTokenSchema = v.object({
  accessToken: v.string(),
  clientId: v.optional(v.string()),
});

/** Ten minutes before expiry, or halfway through a lifetime of ten minutes or less. Never in the past. */
export const refreshAlarmAt = (
  token: Pick<Token, "issuedAt" | "expiresAt">,
  now: number,
): number => {
  const lifetimeMs = token.expiresAt - token.issuedAt;
  const refreshAt =
    lifetimeMs > refreshLeadMs
      ? token.expiresAt - refreshLeadMs
      : token.issuedAt + lifetimeMs / 2;
  return Math.max(refreshAt, now + minimumAlarmDelayMs);
};

export const cooldownMs = (failures: number): number =>
  Math.min(firstCooldownMs * 2 ** (failures - 1), maximumCooldownMs);

/**
 * Stub alert. The project has no admin notification channel yet, so this only
 * writes an error log that Workers observability keeps.
 */
export const alertAdmin = (provider: string): void => {
  console.error(
    "Provider token requires reauthentication. Update the provider credentials.",
    { provider },
  );
};

export class TokenManager
  extends DurableObject<TokenManagerBindings>
  implements ProviderTokenManager
{
  private token: Token | undefined;
  private block: RefreshBlock | undefined;
  private refreshing: Promise<Token> | undefined;

  constructor(ctx: DurableObjectState, env: TokenManagerBindings) {
    super(ctx, env);
    // Loading once while no request can run keeps memory the single source of
    // truth afterwards, so no request can restore a token another one deleted.
    void ctx.blockConcurrencyWhile(async () => {
      this.block = await ctx.storage.get<RefreshBlock>(blockKey);
      const stored = await ctx.storage.get<StoredToken>(tokenKey);
      if (stored) this.token = await this.decrypt(stored);
    });
  }

  async getAccessToken(provider: string): Promise<ProviderAccessToken> {
    if (this.token && this.token.expiresAt > Date.now())
      return this.token.access;
    return (await this.refreshOnce(provider)).access;
  }

  async alarm(): Promise<void> {
    if (!this.token) return;
    const { provider } = this.token;
    try {
      await this.refreshOnce(provider);
    } catch (error) {
      console.error("Scheduled provider token refresh failed.", {
        provider,
        status:
          error instanceof ProviderTokenError ? error.status : "refresh_failed",
      });
    }
  }

  async invalidateAccessToken(
    provider: string,
    staleAccessToken: string,
  ): Promise<void> {
    if (
      this.token?.provider !== provider ||
      this.token.access.accessToken !== staleAccessToken
    )
      return;
    this.token = undefined;
    await this.ctx.storage.delete(tokenKey);
  }

  async markReauthenticationRequired(
    provider: string,
    staleAccessToken: string,
  ): Promise<void> {
    const token = this.token;
    if (
      token?.provider !== provider ||
      token.access.accessToken !== staleAccessToken
    )
      return;
    await this.invalidateAccessToken(provider, staleAccessToken);
    await this.saveBlock({
      reason: "reauth_required",
      credentialFingerprint: token.credentialFingerprint,
    });
    alertAdmin(provider);
  }

  private refreshOnce(provider: string): Promise<Token> {
    this.refreshing ??= this.refresh(provider).finally(() => {
      this.refreshing = undefined;
    });
    return this.refreshing;
  }

  private async refresh(provider: string): Promise<Token> {
    const adapter = getProviderTokenAdapter(provider);
    if (!adapter) throw new Error("Provider credentials are not managed.");
    const secret = this.encryptionSecret();
    const issuedAt = Date.now();
    if (this.block?.reason === "cooldown" && this.block.until > issuedAt)
      throw new ProviderTokenError(
        "refresh_failed",
        "Provider token refresh is cooling down.",
      );

    const credentials = await adapter.getCredentials(this.env);
    const { credentialFingerprint } = credentials;
    // Changed credentials get a fresh attempt; the same ones stay blocked.
    if (
      this.block?.reason === "reauth_required" &&
      this.block.credentialFingerprint === credentialFingerprint
    )
      throw new ProviderTokenError(
        "reauth_required",
        "Provider credentials require reauthentication.",
      );

    let grant: ProviderTokenGrant;
    try {
      grant = await credentials.issueToken();
    } catch (error) {
      throw await this.recordFailure(provider, credentialFingerprint, error);
    }

    const token: Token = {
      provider,
      ...grant,
      issuedAt,
      credentialFingerprint,
    };
    await this.ctx.storage.put<StoredToken>(
      tokenKey,
      await this.encrypt(secret, token),
    );
    await this.ctx.storage.delete([blockKey, legacyCredentialKey]);
    this.token = token;
    this.block = undefined;
    await this.ctx.storage.setAlarm(refreshAlarmAt(token, Date.now()));
    return token;
  }

  private async recordFailure(
    provider: string,
    credentialFingerprint: string,
    error: unknown,
  ): Promise<ProviderTokenError> {
    if (
      error instanceof ProviderTokenError &&
      error.status === "reauth_required"
    ) {
      await this.saveBlock({
        reason: "reauth_required",
        credentialFingerprint,
      });
      alertAdmin(provider);
      return error;
    }

    const failures =
      this.block?.reason === "cooldown" ? this.block.failures + 1 : 1;
    await this.saveBlock({
      reason: "cooldown",
      failures,
      until: Date.now() + cooldownMs(failures),
    });
    return error instanceof ProviderTokenError
      ? error
      : new ProviderTokenError(
          "refresh_failed",
          "Provider token renewal failed.",
        );
  }

  private async saveBlock(block: RefreshBlock): Promise<void> {
    this.block = block;
    await this.ctx.storage.put<RefreshBlock>(blockKey, block);
  }

  private async encrypt(secret: string, token: Token): Promise<StoredToken> {
    const { access, ...rest } = token;
    return { ...rest, ...(await encryptToken(secret, JSON.stringify(access))) };
  }

  private async decrypt(stored: StoredToken): Promise<Token | undefined> {
    const { ciphertext, iv, ...rest } = stored;
    try {
      const plaintext = await decryptToken(this.encryptionSecret(), {
        ciphertext,
        iv,
      });
      const access = v.parse(accessTokenSchema, JSON.parse(plaintext));
      return { ...rest, access };
    } catch {
      console.error("Stored provider token could not be decrypted.", {
        provider: rest.provider,
      });
      return undefined;
    }
  }

  private encryptionSecret(): string {
    const secret = readTokenManagerEnv(this.env).TOKEN_ENCRYPTION_KEY;
    if (secret === undefined)
      throw new Error("The token encryption key is not configured.");
    return secret;
  }
}
