import { cn } from "@foundly/ui/lib/utils";
import type { LinkPresetProps } from "./types";
import { linkCardStyle } from "./card-style";
import { ProviderIcon } from "./provider-icon";
import { ActionSlot, MediaSlot } from "./slots";
import { LinkTitle } from "./title";

export function SquareLargeLinkContent({
  item,
  metadata,
  view,
  isEditing,
  handle,
  onCommand,
}: LinkPresetProps) {
  return (
    <div
      className={cn(
        "bento-link-card flex size-full min-h-0 min-w-0 gap-3 bg-background p-5",
        "flex-col-reverse",
      )}
      style={linkCardStyle(view.card)}
    >
      <MediaSlot
        media={view.media}
        preset="squareLarge"
        imageLocked={view.imageLocked}
        item={item}
        isEditing={isEditing}
        handle={handle}
        onCommand={onCommand}
        className="flex-3"
      />
      <div
        className={cn(
          "flex min-h-0 min-w-0 flex-col items-start gap-3",
          "flex-3 items-stretch justify-between",
        )}
      >
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-col items-start gap-2",
            "flex-1 items-stretch",
          )}
        >
          <ProviderIcon
            metadata={metadata}
            url={item.data.url}
            isEditing={isEditing}
          />
          <LinkTitle
            item={item}
            isEditing={isEditing}
            preset="squareLarge"
            onCommand={onCommand}
          />
        </div>
        <ActionSlot action={view.action} />
      </div>
    </div>
  );
}
