import type { ProviderAccessToken } from "@grabbin/shared/types/provider-token-manager";
import type {
  ProviderTokenAdapter,
  ProviderTokenCredentials,
  ProviderTokenGrant,
  ProviderTokenStatus,
  ProviderTokenStorage,
  ProviderTokenTransaction,
  StoredProviderToken,
} from "./types";
import { decryptToken, encryptToken, fingerprint } from "./crypto";
import { ProviderTokenError } from "./errors";

const refreshBeforeMs = 10 * 60_000;

type TokenResult =
  | { token: ProviderAccessToken }
  | { error: ProviderTokenError };

export abstract class ProviderToken<
  Credentials extends ProviderTokenCredentials,
> implements ProviderTokenAdapter {
  abstract readonly provider: string;

  protected constructor(
    private readonly storage: ProviderTokenStorage,
    private readonly encryptionSecret: string | undefined,
  ) {}

  protected abstract readCredentials(): Promise<Credentials>;
  protected abstract issueToken(
    credentials: Credentials,
  ): Promise<ProviderTokenGrant>;

  async getAccessToken(): Promise<ProviderAccessToken> {
    let credentials: Credentials | undefined;
    let credentialsError: ProviderTokenError | undefined;
    try {
      credentials = await this.readCredentials();
    } catch (error) {
      if (!(error instanceof ProviderTokenError)) throw error;
      credentialsError = error;
    }

    const result = await this.storage.withLock(this.provider, (transaction) =>
      this.getLockedAccessToken(transaction, credentials, credentialsError),
    );
    if ("error" in result) throw result.error;
    return result.token;
  }

  async invalidateAccessToken(staleAccessToken: string): Promise<void> {
    const tokenFingerprint = await fingerprint(staleAccessToken);
    await this.storage.withLock(this.provider, (transaction) =>
      transaction.deleteIfCurrent(tokenFingerprint),
    );
  }

  async markReauthenticationRequired(staleAccessToken: string): Promise<void> {
    const tokenFingerprint = await fingerprint(staleAccessToken);
    await this.storage.withLock(this.provider, (transaction) =>
      transaction.markReauthenticationRequiredIfCurrent(tokenFingerprint),
    );
  }

  private async getLockedAccessToken(
    transaction: ProviderTokenTransaction,
    credentials: Credentials | undefined,
    credentialsError: ProviderTokenError | undefined,
  ): Promise<TokenResult> {
    const current = await transaction.find();
    if (credentialsError) {
      await this.saveStatus(transaction, current, credentialsError.status);
      return { error: credentialsError };
    }
    if (credentials === undefined)
      throw new Error("Provider credentials were not loaded.");

    if (
      current?.status === "reauth_required" &&
      current.credentialFingerprint === credentials.credentialFingerprint
    )
      return {
        error: new ProviderTokenError(
          "reauth_required",
          "Provider credentials require reauthentication.",
        ),
      };

    const cachedToken = await this.readCachedToken(
      transaction,
      current,
      credentials,
    );
    if (cachedToken !== undefined) return cachedToken;
    return this.refreshToken(transaction, current, credentials);
  }

  private async readCachedToken(
    transaction: ProviderTokenTransaction,
    current: StoredProviderToken | undefined,
    credentials: Credentials,
  ): Promise<TokenResult | undefined> {
    if (
      current?.status !== "active" ||
      current.credentialFingerprint !== credentials.credentialFingerprint ||
      current.expiresAt === null ||
      current.expiresAt.getTime() <= Date.now() + refreshBeforeMs ||
      current.tokenCiphertext === null ||
      current.initializationVector === null
    )
      return undefined;

    const encryptionSecret = this.readEncryptionSecret();
    if (encryptionSecret === undefined) {
      const error = new ProviderTokenError(
        "refresh_failed",
        "Provider token encryption is unavailable.",
      );
      await this.saveStatus(transaction, current, error.status);
      return { error };
    }

    try {
      return {
        token: {
          accessToken: await decryptToken(
            encryptionSecret,
            current.tokenCiphertext,
            current.initializationVector,
          ),
          ...(credentials.clientId === undefined
            ? {}
            : { clientId: credentials.clientId }),
        },
      };
    } catch {
      const error = new ProviderTokenError(
        "refresh_failed",
        "Provider token could not be decrypted.",
      );
      await this.saveStatus(transaction, current, error.status);
      return { error };
    }
  }

  private async refreshToken(
    transaction: ProviderTokenTransaction,
    current: StoredProviderToken | undefined,
    credentials: Credentials,
  ): Promise<TokenResult> {
    let grant: ProviderTokenGrant;
    try {
      grant = await this.issueToken(credentials);
    } catch (error) {
      const tokenError =
        error instanceof ProviderTokenError
          ? error
          : new ProviderTokenError(
              "refresh_failed",
              "Provider token renewal failed.",
            );
      await this.saveStatus(
        transaction,
        current,
        tokenError.status,
        credentials.credentialFingerprint,
      );
      return { error: tokenError };
    }

    const encryptionSecret = this.readEncryptionSecret();
    if (encryptionSecret === undefined) {
      const error = new ProviderTokenError(
        "refresh_failed",
        "Provider token encryption is unavailable.",
      );
      await this.saveStatus(
        transaction,
        current,
        error.status,
        credentials.credentialFingerprint,
      );
      return { error };
    }

    try {
      const encrypted = await encryptToken(encryptionSecret, grant.accessToken);
      await transaction.save({
        provider: this.provider,
        ...encrypted,
        credentialFingerprint: credentials.credentialFingerprint,
        tokenFingerprint: await fingerprint(grant.accessToken),
        expiresAt: grant.expiresAt,
        status: "active",
        lastRefreshedAt: new Date(),
      });
    } catch {
      const error = new ProviderTokenError(
        "refresh_failed",
        "Provider token could not be stored.",
      );
      await this.saveStatus(
        transaction,
        current,
        error.status,
        credentials.credentialFingerprint,
      );
      return { error };
    }

    return {
      token: {
        accessToken: grant.accessToken,
        ...(credentials.clientId === undefined
          ? {}
          : { clientId: credentials.clientId }),
      },
    };
  }

  private readEncryptionSecret(): string | undefined {
    const secret = this.encryptionSecret?.trim();
    return secret === undefined || secret.length < 32 ? undefined : secret;
  }

  private saveStatus(
    transaction: ProviderTokenTransaction,
    previous: StoredProviderToken | undefined,
    status: Exclude<ProviderTokenStatus, "active">,
    credentialFingerprint = previous?.credentialFingerprint ?? "",
  ): Promise<void> {
    return transaction.save({
      provider: this.provider,
      tokenCiphertext: previous?.tokenCiphertext ?? null,
      initializationVector: previous?.initializationVector ?? null,
      credentialFingerprint,
      tokenFingerprint: previous?.tokenFingerprint ?? null,
      expiresAt: previous?.expiresAt ?? null,
      status,
      lastRefreshedAt: previous?.lastRefreshedAt ?? null,
    });
  }
}
