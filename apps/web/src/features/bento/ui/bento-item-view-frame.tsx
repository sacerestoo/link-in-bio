import type { BentoItem } from "@foundly/domain/bento";
import type {
  BentoLayoutMode,
  BentoSizePreset,
} from "@foundly/domain/bento-layout";
import type { ReactElement, ReactNode } from "react";
import { cn } from "@foundly/ui/lib/utils";

type BentoItemViewFrameProps = Readonly<{
  item: BentoItem;
  mode: BentoLayoutMode;
  children: ReactNode;
  isEditing?: boolean;
}>;

export const getBentoItemRadius = (
  item: BentoItem,
  preset: BentoSizePreset,
): number => {
  if (item.type === "section") return 20;
  if (preset === "halfBanner") return 20;
  if (preset === "squareLarge") return 28;
  return 24;
};

export function BentoItemViewFrame({
  item,
  mode,
  children,
  isEditing = false,
}: BentoItemViewFrameProps): ReactElement {
  const isPublicLink = item.type === "link" && !isEditing;
  const isMediaDragHandle = isEditing && item.type === "media";
  const borderRadius = getBentoItemRadius(item, item.layouts[mode].preset);

  return (
    <article
      className={cn(
        "bento-item-card h-full min-h-0 min-w-0 overflow-hidden shadow-bento-item",
        isPublicLink ? "bento-link-view-frame surface-line" : undefined,
        isMediaDragHandle
          ? "bento-item-drag-handle cursor-grab active:cursor-grabbing"
          : undefined,
      )}
      style={{ borderRadius }}
    >
      {children}
    </article>
  );
}
