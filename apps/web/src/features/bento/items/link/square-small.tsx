import type { LinkPresetProps } from "./types";
import { ProviderIcon } from "./provider-icon";
import { LinkTitle } from "./title";

export function SquareSmallLinkContent({
  item,
  metadata,
  isEditing,
  onCommand,
}: LinkPresetProps) {
  return (
    <div className="bento-link-card flex size-full min-h-0 min-w-0 flex-col items-start justify-between gap-3 bg-background p-5">
      <div className="flex min-h-0 w-full flex-1 flex-col gap-2">
        <ProviderIcon
          metadata={metadata}
          url={item.data.url}
          isEditing={isEditing}
          preset="squareSmall"
        />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <LinkTitle
            item={item}
            metadata={metadata}
            isEditing={isEditing}
            preset="squareSmall"
            onCommand={onCommand}
          />
        </div>
      </div>
    </div>
  );
}
