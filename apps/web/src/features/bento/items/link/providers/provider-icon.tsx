import type { ScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import { getProviderIconUrl } from "@grabbin/contracts/provider-icon-url";
import { useState } from "react";

type ProviderIconProps = Readonly<{
  metadata: Pick<ScrapperMetadataResponse, "provider" | "favicon_url">;
}>;

type IconSource = "provider" | "favicon" | "fallback";

const FallbackLinkIcon = () => (
  <svg
    aria-hidden="true"
    className="size-6 shrink-0 -rotate-z-45"
    fill="none"
    height="24"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    viewBox="0 0 24 24"
    width="24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="m11 6 1.5-1.5a5 5 0 018.415 3.51A5 5 0 0119.5 11.5L18 13" />
    <path d="m13 18-1.5 1.5a5 5 0 01-8.415-3.51A5 5 0 014.5 12.5L6 11" />
    <path d="m9 15 6-6" />
  </svg>
);

export const ProviderIcon = ({ metadata }: ProviderIconProps) => {
  const providerIconUrl = getProviderIconUrl(metadata.provider);
  const [source, setSource] = useState<IconSource>(
    providerIconUrl === undefined
      ? metadata.favicon_url === ""
        ? "fallback"
        : "favicon"
      : "provider",
  );
  const src =
    source === "provider"
      ? providerIconUrl
      : source === "favicon"
        ? metadata.favicon_url
        : undefined;

  if (src === undefined || src === "") return <FallbackLinkIcon />;

  return (
    <img
      alt=""
      aria-hidden="true"
      className="size-6 shrink-0 object-contain"
      loading="lazy"
      onError={() => {
        if (source === "provider") {
          setSource(metadata.favicon_url === "" ? "fallback" : "favicon");
          return;
        }
        setSource("fallback");
      }}
      referrerPolicy="no-referrer"
      src={src}
    />
  );
};
