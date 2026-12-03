import type { ScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import { ProviderIcon } from "./provider-icon";

export type ProviderRendererProps = Readonly<{
  metadata: ScrapperMetadataResponse;
}>;

export const GenericProviderRenderer = ({
  metadata,
}: ProviderRendererProps) => (
  <div className="flex min-w-0 flex-col gap-3">
    <div className="flex min-w-0 items-center gap-3">
      <ProviderIcon
        key={`${metadata.provider}:${metadata.favicon_url}`}
        metadata={metadata}
      />
      <p className="min-w-0 leading-relaxed font-medium wrap-break-word">
        {metadata.title ??
          metadata.site_name ??
          new URL(metadata.final_url).hostname}
      </p>
    </div>
    {metadata.image_url === null || metadata.image_url === "" ? (
      <div
        aria-hidden="true"
        className="aspect-video w-full rounded-md bg-secondary object-cover"
      />
    ) : (
      <img
        alt=""
        className="aspect-video w-full rounded-md bg-secondary object-cover"
        loading="lazy"
        referrerPolicy="no-referrer"
        src={metadata.image_url}
      />
    )}
  </div>
);
