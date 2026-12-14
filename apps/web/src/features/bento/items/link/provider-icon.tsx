import type { ScrapperMetadataResponse } from "@foundly/contracts/metadata";
import { getProviderIconUrl } from "@foundly/contracts/provider-icon-url";
import { Link } from "@foundly/ui/components/link";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import { cn } from "@foundly/ui/lib/utils";
import { useContext, useState, type ReactElement } from "react";
import { BentoDemoContext } from "../../demo-context";

type ProviderIconProps = Readonly<{
  metadata: ScrapperMetadataResponse | undefined;
  url: string;
  isEditing: boolean;
}>;

type IconSource = "provider" | "favicon" | "fallback";
type FailedIconSource = Readonly<{ key: string; source: IconSource }>;

export function ProviderIcon({
  metadata,
  url,
  isEditing,
}: ProviderIconProps): ReactElement {
  const isDemo = useContext(BentoDemoContext);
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
    metadata === undefined ? "size-5" : undefined,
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
    "relative inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg image-outline shadow-xs";

  return (
    <PermissionGate
      allowed={isEditing && !isDemo}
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
