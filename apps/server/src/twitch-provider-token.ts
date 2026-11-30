import type {
  ProviderTokenCredentials,
  ProviderTokenGrant,
  ProviderTokenStorage,
} from "@grabbin/provider-tokens/types";
import { fingerprint } from "@grabbin/provider-tokens/crypto";
import { ProviderTokenError } from "@grabbin/provider-tokens/errors";
import { ProviderToken } from "@grabbin/provider-tokens/provider-token";

const tokenUrl = "https://id.twitch.tv/oauth2/token";

interface TwitchCredentials extends ProviderTokenCredentials {
  clientId: string;
  clientSecret: string;
}

interface TwitchTokenSettings {
  TWITCH_CLIENT_ID?: string;
  TWITCH_CLIENT_SECRET?: string;
  TOKEN_ENCRYPTION_KEY?: string;
}

export class TwitchTokenProvider extends ProviderToken<TwitchCredentials> {
  readonly provider = "twitch";
  private readonly settings: TwitchTokenSettings;

  constructor(storage: ProviderTokenStorage, settings: TwitchTokenSettings) {
    super(storage, settings.TOKEN_ENCRYPTION_KEY);
    this.settings = settings;
  }

  protected async readCredentials(): Promise<TwitchCredentials> {
    const clientId = this.settings.TWITCH_CLIENT_ID?.trim() ?? "";
    const clientSecret = this.settings.TWITCH_CLIENT_SECRET?.trim() ?? "";
    if (clientId.length === 0 || clientSecret.length === 0)
      throw new ProviderTokenError(
        "reauth_required",
        "Twitch credentials are not configured.",
      );

    return {
      clientId,
      clientSecret,
      credentialFingerprint: await fingerprint(`${clientId}:${clientSecret}`),
    };
  }

  protected async issueToken(
    credentials: TwitchCredentials,
  ): Promise<ProviderTokenGrant> {
    let response: Response;
    try {
      response = await fetch(tokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: credentials.clientId,
          client_secret: credentials.clientSecret,
          grant_type: "client_credentials",
        }),
      });
    } catch {
      throw new ProviderTokenError(
        "refresh_failed",
        "Twitch token service is unavailable.",
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ProviderTokenError(
        "refresh_failed",
        "Twitch returned an invalid token response.",
      );
    }

    if (!response.ok) {
      const status =
        response.status === 400 || response.status === 401
          ? "reauth_required"
          : "refresh_failed";
      throw new ProviderTokenError(status, "Twitch token renewal failed.");
    }

    if (
      typeof payload !== "object" ||
      payload === null ||
      !("access_token" in payload) ||
      typeof payload.access_token !== "string" ||
      payload.access_token.length === 0 ||
      !("expires_in" in payload) ||
      typeof payload.expires_in !== "number" ||
      !Number.isFinite(payload.expires_in) ||
      payload.expires_in <= 0
    )
      throw new ProviderTokenError(
        "refresh_failed",
        "Twitch returned an invalid token response.",
      );

    return {
      accessToken: payload.access_token,
      expiresAt: new Date(Date.now() + payload.expires_in * 1000),
    };
  }
}
