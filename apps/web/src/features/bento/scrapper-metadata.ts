import {
  isScrapperMetadataResponse,
  type ScrapperMetadataResponse,
} from "@foundly/contracts/metadata";

export const getScrapperMetadata = (
  metadata: unknown,
): ScrapperMetadataResponse | undefined =>
  isScrapperMetadataResponse(metadata) ? metadata : undefined;
