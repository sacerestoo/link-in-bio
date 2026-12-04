import {
  isScrapperMetadataResponse,
  type ScrapperMetadataResponse,
} from "@grabbin/contracts/metadata";

export const getScrapperMetadata = (
  metadata: unknown,
): ScrapperMetadataResponse | undefined =>
  isScrapperMetadataResponse(metadata) ? metadata : undefined;
