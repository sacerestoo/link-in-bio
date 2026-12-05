import type { ScrapperMetadataResponse } from "@foundly/contracts/metadata";
import { mutationOptions } from "@tanstack/react-query";
import { fetchBentoLinkMetadata } from "./api";

export const bentoMutationKeys = {
  fetchLinkMetadata: ["bento", "link-metadata"] as const,
};

export const bentoMutations = {
  fetchLinkMetadata: () =>
    mutationOptions<ScrapperMetadataResponse, Error, string>({
      mutationKey: bentoMutationKeys.fetchLinkMetadata,
      mutationFn: (url) => fetchBentoLinkMetadata(url),
    }),
};
