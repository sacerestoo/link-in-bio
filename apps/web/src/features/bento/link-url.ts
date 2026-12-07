import * as v from "valibot";

const httpsLinkUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.maxLength(2048),
  v.url(),
  v.check((value) => value.toLowerCase().startsWith("https://")),
);

export const INVALID_BENTO_LINK_MESSAGE = "Enter a valid HTTPS URL.";

export const normalizeBentoLinkUrl = (value: string): string | undefined => {
  const trimmedValue = value.trim();
  if (/\s/u.test(trimmedValue)) return undefined;
  const url = /^https?:\/\//iu.test(trimmedValue)
    ? trimmedValue
    : `https://${trimmedValue}`;
  if (!v.safeParse(httpsLinkUrlSchema, url).success) return undefined;
  return new URL(url).hostname.includes(".") ? url : undefined;
};
