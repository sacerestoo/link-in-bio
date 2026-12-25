import type { BetterAuthOptions } from "better-auth";
import { genericOAuth, line } from "better-auth/plugins/generic-oauth";
import { google, verifyGoogleIdToken } from "better-auth/social-providers";
import { jwtVerify } from "jose";
import type { ServerEnv } from "./env";

const googleOptions = (clientId: string, clientSecret: string) => {
  const options = { clientId, clientSecret, disableImplicitSignUp: true };
  const provider = google(options);
  return {
    ...options,
    async getUserInfo(tokens: Parameters<typeof provider.getUserInfo>[0]) {
      if (tokens.idToken === undefined) return null;
      const claims = await verifyGoogleIdToken({
        token: tokens.idToken,
        audience: clientId,
      });
      if (
        typeof claims?.sub !== "string" ||
        claims.sub.length === 0 ||
        typeof claims.exp !== "number" ||
        typeof claims.iat !== "number" ||
        (claims.azp !== undefined && claims.azp !== clientId)
      )
        return null;
      return provider.getUserInfo(tokens);
    },
  };
};

export const createSocialProviders = (
  settings: ServerEnv,
): NonNullable<BetterAuthOptions["socialProviders"]> => ({
  ...(settings.GOOGLE_CLIENT_ID === undefined ||
  settings.GOOGLE_CLIENT_SECRET === undefined
    ? {}
    : {
        google: googleOptions(
          settings.GOOGLE_CLIENT_ID,
          settings.GOOGLE_CLIENT_SECRET,
        ),
      }),
  ...(settings.TWITTER_CLIENT_ID === undefined ||
  settings.TWITTER_CLIENT_SECRET === undefined
    ? {}
    : {
        twitter: {
          clientId: settings.TWITTER_CLIENT_ID,
          clientSecret: settings.TWITTER_CLIENT_SECRET,
          disableImplicitSignUp: true,
        },
      }),
});

export const createLineOAuthPlugins = (settings: ServerEnv) => {
  if (
    settings.LINE_CLIENT_ID === undefined ||
    settings.LINE_CLIENT_SECRET === undefined
  ) {
    return [];
  }
  const clientId = settings.LINE_CLIENT_ID;
  const clientSecret = settings.LINE_CLIENT_SECRET;
  const provider = line({
    clientId,
    clientSecret,
    disableImplicitSignUp: true,
  });
  return [
    genericOAuth({
      config: [
        {
          ...provider,
          async getUserInfo(tokens) {
            if (tokens.idToken === undefined || !provider.getUserInfo)
              return null;
            try {
              const { payload } = await jwtVerify(
                tokens.idToken,
                new TextEncoder().encode(clientSecret),
                {
                  algorithms: ["HS256"],
                  issuer: "https://access.line.me",
                  audience: clientId,
                  requiredClaims: ["exp", "iat", "sub"],
                  maxTokenAge: "1h",
                },
              );
              if (typeof payload.sub !== "string" || !payload.sub) return null;
            } catch {
              return null;
            }
            return provider.getUserInfo(tokens);
          },
        },
      ],
    }),
  ];
};
