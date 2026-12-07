import { timingSafeEqual } from "node:crypto";

export const matchesPreviewProxyToken = (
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
