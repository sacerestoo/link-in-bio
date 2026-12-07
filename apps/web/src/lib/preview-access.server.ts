import { createRemoteJWKSet, jwtVerify } from "jose";
import { isPreviewHostname } from "./preview-host";

type AccessEnv = {
  PREVIEW_ACCESS_DOMAIN?: string;
  PREVIEW_ACCESS_AUD?: string;
  PREVIEW_WEB_ORIGIN?: string;
};

const accessKeys = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export const hasPreviewAccess = async (request: Request, env: AccessEnv) => {
  const url = new URL(request.url);
  const jwt = request.headers.get("cf-access-jwt-assertion");
  const domain = env.PREVIEW_ACCESS_DOMAIN;
  const audience = env.PREVIEW_ACCESS_AUD;
  if (
    !isPreviewHostname(url.hostname) ||
    url.origin !== env.PREVIEW_WEB_ORIGIN ||
    jwt === null ||
    domain === undefined ||
    !/^[a-z0-9-]+\.cloudflareaccess\.com$/u.test(domain) ||
    audience === undefined ||
    audience.length === 0
  )
    return false;

  const issuer = `https://${domain}`;
  const jwks =
    accessKeys.get(issuer) ??
    createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));
  accessKeys.set(issuer, jwks);
  try {
    await jwtVerify(jwt, jwks, {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp"],
    });
    return true;
  } catch {
    return false;
  }
};
