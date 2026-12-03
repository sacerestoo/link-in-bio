import { Type, type Static } from "typebox";
import { Value } from "typebox/value";
import * as v from "valibot";
import {
  isProviderData,
  isProviderId,
  type ProviderDataByProvider,
  type ProviderId,
} from "./provider-data";

export const metadataRequestSchema = v.strictObject({
  url: v.pipe(v.string(), v.minLength(1), v.maxLength(2048)),
  mode: v.optional(v.picklist(["fetcher", "session"]), "fetcher"),
});

export type MetadataRequest = v.InferOutput<typeof metadataRequestSchema>;

export const scrapperMetadataRequestSchema = v.strictObject({
  url: v.pipe(v.string(), v.minLength(1), v.maxLength(2048)),
  provider: v.pipe(v.string(), v.minLength(1)),
  target: v.pipe(v.string(), v.minLength(1)),
  mode: v.picklist(["fetcher", "session"]),
  accessToken: v.optional(
    v.pipe(v.string(), v.minLength(1), v.maxLength(4096)),
  ),
  clientId: v.optional(v.pipe(v.string(), v.minLength(1), v.maxLength(256))),
});

export type ScrapperMetadataRequest = v.InferOutput<
  typeof scrapperMetadataRequestSchema
>;

const nullableString = Type.Union([Type.String(), Type.Null()]);

export const scrapperMetadataResponseFieldsSchema = Type.Object(
  {
    requested_url: Type.String(),
    final_url: Type.String(),
    http_status: Type.Integer(),
    title: nullableString,
    description: nullableString,
    image_url: nullableString,
    site_name: nullableString,
    type: nullableString,
    canonical_url: nullableString,
    favicon_url: nullableString,
    target_type: nullableString,
    fetcher: Type.Union([
      Type.Literal("Fetcher"),
      Type.Literal("FetcherSession"),
      Type.Literal("yt-dlp"),
    ]),
    is_fallback: Type.Boolean(),
  },
  { additionalProperties: true },
);

const scrapperMetadataResponseKeys = new Set([
  ...Object.keys(scrapperMetadataResponseFieldsSchema.properties),
  "provider",
  "provider_data",
]);

type ScrapperMetadataResponseCommon = Readonly<
  Static<typeof scrapperMetadataResponseFieldsSchema>
>;

export type ScrapperMetadataResponse = ScrapperMetadataResponseCommon &
  {
    [Provider in ProviderId]: Readonly<{
      provider: Provider;
      provider_data: ProviderDataByProvider[Provider];
    }>;
  }[ProviderId];

export const isScrapperMetadataResponse = (
  value: unknown,
): value is ScrapperMetadataResponse => {
  if (
    !Value.Check(scrapperMetadataResponseFieldsSchema, value) ||
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  )
    return false;

  const response = value as Record<string, unknown>;
  if (
    Object.keys(response).some((key) => !scrapperMetadataResponseKeys.has(key))
  )
    return false;

  const provider = response.provider;
  return (
    typeof provider === "string" &&
    isProviderId(provider) &&
    isProviderData(provider, response.provider_data)
  );
};

export const parseScrapperMetadataResponse = (
  value: unknown,
): ScrapperMetadataResponse => {
  if (!isScrapperMetadataResponse(value))
    throw new TypeError("Invalid Scrapper metadata response.");
  return value;
};
