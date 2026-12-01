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

// Valibot expects a boolean check; don't leak isJSONObject's any-based type guard.
const isBentoJsonObject = (value: unknown): boolean => isJSONObject(value);

const bentoJsonObjectSchema = v.custom<BentoJsonObject>(
  isBentoJsonObject,
  "Value must be a JSON object.",
);

const bentoLinkDataSchema = v.strictObject({
  url: httpsUrlSchema,
  metadata: v.optional(bentoJsonObjectSchema),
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
