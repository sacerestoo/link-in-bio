import { isJSONObject } from "es-toolkit/predicate";
import * as v from "valibot";
import { bentoItemBaseFields, httpsUrlSchema } from "./bento-item-base";

type BentoJsonValue =
  | string
  | number
  | boolean
  | null
  | BentoJsonValue[]
  | { [key: string]: BentoJsonValue };

type BentoJsonObject = Record<string, BentoJsonValue>;
type BentoLinkMetadata = BentoJsonObject & { image_url?: string | null };

const isBentoLinkMetadata = (value: unknown): value is BentoLinkMetadata => {
  if (!isJSONObject(value)) return false;

  // Older saved metadata may still use an empty string for no preview.
  const imageUrl: unknown = value.image_url;
  return (
    imageUrl === undefined || imageUrl === null || typeof imageUrl === "string"
  );
};

const bentoLinkMetadataSchema = v.custom<BentoLinkMetadata>(
  isBentoLinkMetadata,
  "Metadata image_url must be a string or null.",
);

const bentoLinkDataSchema = v.strictObject({
  url: httpsUrlSchema,
  metadata: v.optional(bentoLinkMetadataSchema),
});

const bentoLinkStyleSchema = v.strictObject({});

export const bentoLinkItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("link"),
  data: bentoLinkDataSchema,
  style: bentoLinkStyleSchema,
});

export const bentoRssItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("rss"),
  data: bentoLinkDataSchema,
  style: bentoLinkStyleSchema,
});

export const bentoSpotifyItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("spotify"),
  data: bentoLinkDataSchema,
  style: bentoLinkStyleSchema,
});

export const bentoTweetItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("tweet"),
  data: bentoLinkDataSchema,
  style: bentoLinkStyleSchema,
});
