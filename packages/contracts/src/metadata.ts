import * as v from "valibot";
import {
  isAnyProviderData,
  isProviderData,
  isProviderId,
  type ProviderData,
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

const scrapperMetadataResponseSchema = v.strictObject({
  requested_url: v.string(),
  final_url: v.string(),
  provider: v.string(),
  http_status: v.number(),
  title: v.string(),
  description: v.string(),
  image_url: v.string(),
  site_name: v.string(),
  type: v.string(),
  canonical_url: v.string(),
  favicon_url: v.string(),
  target_type: v.nullable(v.string()),
  provider_data: v.custom<ProviderData>((value) => isAnyProviderData(value)),
  fetcher: v.picklist(["Fetcher", "FetcherSession", "yt-dlp"]),
  is_fallback: v.boolean(),
});

type ScrapperMetadataResponseCommon = Readonly<{
  requested_url: string;
  final_url: string;
  http_status: number;
  title: string;
  description: string;
  image_url: string;
  site_name: string;
  type: string;
  canonical_url: string;
  favicon_url: string;
  target_type: string | null;
  fetcher: "Fetcher" | "FetcherSession" | "yt-dlp";
  is_fallback: boolean;
}>;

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
  const result = v.safeParse(scrapperMetadataResponseSchema, value);
  if (!result.success || !isProviderId(result.output.provider)) return false;

  return isProviderData(result.output.provider, result.output.provider_data);
};

export const parseScrapperMetadataResponse = (
  value: unknown,
): ScrapperMetadataResponse => {
  if (!isScrapperMetadataResponse(value))
    throw new TypeError("Invalid Scrapper metadata response.");
  return value;
};
