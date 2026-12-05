import { cn } from "@foundly/ui/lib/utils";
import type { LinkPresetProps } from "./types";
import { LinkImage } from "./image";
import { ProviderIcon } from "./provider-icon";
import { LinkTitle } from "./title";

export function SquareLargeLinkContent({
  item,
  metadata,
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
    >
      <LinkImage
        item={item}
        metadata={metadata}
        isEditing={isEditing}
        handle={handle}
        onCommand={onCommand}
        imageClassName="flex-3"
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
            preset="squareLarge"
          />
          <LinkTitle
            item={item}
            metadata={metadata}
            isEditing={isEditing}
            preset="squareLarge"
            onCommand={onCommand}
          />
        </div>
      </div>
    </div>
  );
}
