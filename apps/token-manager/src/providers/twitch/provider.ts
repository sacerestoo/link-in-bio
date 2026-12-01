import { fingerprint } from "../../token-crypto";
import { ProviderTokenError, type ProviderTokenAdapter } from "../types";
import { readTwitchEnv } from "./env";

const tokenUrl = "https://id.twitch.tv/oauth2/token";
const credentialRejectionStatuses = new Set([400, 401, 403]);

export const twitchTokenProvider: ProviderTokenAdapter = {
  provider: "twitch",

  async getCredentials(bindings) {
    const settings = readTwitchEnv(bindings);
    const clientId = settings.TWITCH_CLIENT_ID?.trim() ?? "";
    const clientSecret = settings.TWITCH_CLIENT_SECRET?.trim() ?? "";

    if (!clientId || !clientSecret)
      throw new ProviderTokenError(
        "reauth_required",
        "Twitch credentials are not configured.",
      );

    return {
      credentialFingerprint: await fingerprint(`${clientId}:${clientSecret}`),
      issueToken: async () => {
        const grant = await issueTwitchToken(clientId, clientSecret);
        return {
          access: { accessToken: grant.accessToken, clientId },
          expiresAt: grant.expiresAt,
        };
      },
    };
  },
};

const issueTwitchToken = async (
  clientId: string,
  clientSecret: string,
): Promise<{ accessToken: string; expiresAt: number }> => {
  let response: Response;
  try {
    response = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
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
    // Twitch answers a wrong client secret with 403, so it means bad credentials too.
    const status = credentialRejectionStatuses.has(response.status)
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
  ) {
    throw new ProviderTokenError(
      "refresh_failed",
      "Twitch returned an invalid token response.",
    );
  }

  return {
    accessToken: payload.access_token,
    expiresAt: Date.now() + payload.expires_in * 1000,
  };
};
