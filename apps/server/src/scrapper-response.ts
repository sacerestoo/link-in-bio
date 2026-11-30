import {
  parseScrapperMetadataResponse,
  type ScrapperMetadataResponse,
} from "@grabbin/contracts/metadata";

export const readScrapperMetadataResponse = async (
  response: Response,
): Promise<ScrapperMetadataResponse> => {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new TypeError("Metadata extractor returned invalid JSON.");
  }

  return parseScrapperMetadataResponse(body);
};
