import { timingSafeEqual } from "node:crypto";
import type { ServerBindings } from "./env";

export const hasPreviewProxyAccess = (
  headers: Headers,
  secret: string,
): boolean => {
  const supplied = headers.get("x-foundly-preview-token");
  if (supplied === null || secret.length < 32) return false;
  const encoder = new TextEncoder();
  const a = encoder.encode(supplied);
  const b = encoder.encode(secret);
  return a.length === b.length && timingSafeEqual(a, b);
};

export const isPreview = (env: Readonly<ServerBindings>): boolean =>
  env.PREVIEW_PROXY_TOKEN !== undefined;

export const isPreviewOrigin = (
  headers: Headers,
  env: Readonly<ServerBindings>,
) => headers.get("origin") === new URL(env.BETTER_AUTH_URL).origin;
