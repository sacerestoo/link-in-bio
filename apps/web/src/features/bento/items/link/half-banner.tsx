import type { LinkPresetProps } from "./types";
import { ProviderIcon } from "./provider-icon";
import { LinkTitle } from "./title";

export function HalfBannerLinkContent({
  item,
  metadata,
  isEditing,
  onCommand,
}: LinkPresetProps) {
  return (
    <div className="bento-link-card flex size-full min-h-0 min-w-0 items-center justify-between gap-3 bg-background p-5">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <ProviderIcon
          metadata={metadata}
          url={item.data.url}
          isEditing={isEditing}
          preset="halfBanner"
        />
        <div className="min-h-0 min-w-0 flex-1">
          <LinkTitle
            item={item}
            metadata={metadata}
            isEditing={isEditing}
            preset="halfBanner"
            onCommand={onCommand}
          />
        </div>
      </div>
    </div>
  );
}
