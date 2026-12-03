import type { ScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import { getProviderIconUrl } from "@grabbin/contracts/provider-icon-url";
import { Link } from "@grabbin/ui/components/link";
import { useState } from "react";

type ProviderIconProps = Readonly<{
  metadata: Pick<ScrapperMetadataResponse, "provider" | "favicon_url">;
}>;

type IconSource = "provider" | "favicon" | "fallback";

const FallbackLinkIcon = () => (
  <Link
    aria-hidden="true"
    className="size-6 shrink-0"
  />
);

export const ProviderIcon = ({ metadata }: ProviderIconProps) => {
  const providerIconUrl = getProviderIconUrl(metadata.provider);
  const hasFavicon =
    metadata.favicon_url !== null && metadata.favicon_url !== "";
  const [source, setSource] = useState<IconSource>(
    providerIconUrl === undefined
      ? hasFavicon
        ? "favicon"
        : "fallback"
      : "provider",
  );
  const src =
    source === "provider"
      ? providerIconUrl
      : source === "favicon"
        ? metadata.favicon_url
        : undefined;

  if (src === undefined || src === null || src === "")
    return <FallbackLinkIcon />;

  return (
    <img
      alt=""
      aria-hidden="true"
      className="size-6 shrink-0 object-contain"
      loading="lazy"
      onError={() => {
        if (source === "provider") {
          setSource(hasFavicon ? "favicon" : "fallback");
          return;
        }
        setSource("fallback");
      }}
      referrerPolicy="no-referrer"
      src={src}
    />
  );
};
