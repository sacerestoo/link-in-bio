import * as v from "valibot";
import { bentoLayoutEntrySchema } from "./bento-layout";

export const bentoItemIdSchema = v.pipe(v.string(), v.uuid());

export const bentoItemBaseFields = {
  id: bentoItemIdSchema,
  layouts: bentoLayoutEntrySchema.entries.layouts,
};

const httpsUrlSchemaCheck = (url: string): boolean => {
  if (url.length > 2048) return false;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
};

export const httpsUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.maxLength(2048),
  v.url(),
  v.check(
    (url) => url.toLowerCase().startsWith("https://"),
    "HTTPS URL required.",
  ),
);

export const optionalHttpsUrlSchema = v.pipe(
  v.optional(v.string()),
  v.transform((url) => {
    if (url === undefined) return url;
    const trimmedUrl = url.trim();
    if (trimmedUrl.length > 0) return trimmedUrl;
    // Blank optional URLs are omitted instead of being saved as empty strings.
    // oxlint-disable-next-line unicorn/no-useless-undefined
    return undefined;
  }),
  v.check((url) => url === undefined || httpsUrlSchemaCheck(url)),
);
