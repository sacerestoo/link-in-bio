import type { ScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import { getProviderIconUrl } from "@grabbin/contracts/provider-icon-url";
import { Link } from "@grabbin/ui/components/link";
import { PermissionGate } from "@grabbin/ui/components/permission-gate";
import { cn } from "@grabbin/ui/lib/utils";
import { useState, type ReactElement } from "react";
import type { LinkCardPreset } from "./types";

type ProviderIconProps = Readonly<{
  metadata: ScrapperMetadataResponse | undefined;
  url: string;
  isEditing: boolean;
  preset: LinkCardPreset;
}>;

type IconSource = "provider" | "favicon" | "fallback";
type FailedIconSource = Readonly<{ key: string; source: IconSource }>;

export function ProviderIcon({
  metadata,
  url,
  isEditing,
  preset,
}: ProviderIconProps): ReactElement {
  const providerIconUrl =
    metadata === undefined ? undefined : getProviderIconUrl(metadata.provider);
  const hasFavicon =
    metadata !== undefined &&
    metadata.favicon_url !== null &&
    metadata.favicon_url !== "";
  const metadataKey =
    metadata === undefined
      ? undefined
      : `${metadata.provider}:${metadata.favicon_url}`;
  const [failedIconSource, setFailedIconSource] = useState<FailedIconSource>();
  const initialSource: IconSource =
    providerIconUrl === undefined
      ? hasFavicon
        ? "favicon"
        : "fallback"
      : "provider";
  const source =
    metadataKey !== undefined && failedIconSource?.key === metadataKey
      ? failedIconSource.source
      : initialSource;
  const src =
    source === "provider"
      ? providerIconUrl
      : source === "favicon"
        ? metadata?.favicon_url
        : undefined;
  const fallbackClassName = cn(
    "shrink-0",
    metadata === undefined && preset === "squareSmall" ? "size-4" : "size-6",
  );
  const icon =
    src === undefined || src === null || src === "" ? (
      <Link
        aria-hidden="true"
        className={fallbackClassName}
      />
    ) : (
      <img
        alt=""
        aria-hidden="true"
        className="size-full shrink-0 object-contain"
        loading="lazy"
        onError={() => {
          if (metadataKey === undefined) return;
          setFailedIconSource({
            key: metadataKey,
            source:
              source === "provider" && hasFavicon ? "favicon" : "fallback",
          });
        }}
        referrerPolicy="no-referrer"
        src={src}
      />
    );
  const className =
    "relative inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-background outline-depth shadow-xs";

  return (
    <PermissionGate
      allowed={isEditing}
      whenAllowed={
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label="Open link"
          data-bento-item-drag-cancel="true"
          className={cn(
            className,
            "cursor-pointer! transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring/60",
          )}
        >
          {icon}
        </a>
      }
      whenDenied={<span className={className}>{icon}</span>}
    />
  );
}
