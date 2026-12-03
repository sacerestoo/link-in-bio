import {
  isScrapperMetadataResponse,
  type ScrapperMetadataResponse,
} from "@grabbin/contracts/metadata";
import { bentoMediaUploadResponseSchema } from "@grabbin/domain/bento-media";
import * as v from "valibot";

export const bentoMediaUploadResponseContract = v.pipe(
  bentoMediaUploadResponseSchema,
  v.transform((response) => response),
);

export const bentoLinkMetadataResponseContract =
  v.custom<ScrapperMetadataResponse>(
    isScrapperMetadataResponse,
    "Metadata extractor returned an invalid response.",
  );
