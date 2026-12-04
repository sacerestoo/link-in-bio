import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoSizePreset } from "@grabbin/domain/bento-layout";
import type { CSSProperties, ReactElement, ReactNode } from "react";
import { cn } from "@grabbin/ui/lib/utils";

type BentoItemViewFrameProps = Readonly<{
  item: BentoItem;
  children: ReactNode;
  isEditing?: boolean;
}>;

type BentoItemViewStyle = CSSProperties & {
  "--bento-compact-radius": string;
  "--bento-wide-radius": string;
};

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
  children,
  isEditing = false,
}: BentoItemViewFrameProps): ReactElement {
  const isPublicLink = item.type === "link" && !isEditing;
  const isMediaDragHandle = isEditing && item.type === "media";
  const style: BentoItemViewStyle = {
    "--bento-compact-radius": `${getBentoItemRadius(item, item.layouts.compact.preset)}px`,
    "--bento-wide-radius": `${getBentoItemRadius(item, item.layouts.wide.preset)}px`,
  };

  return (
    <article
      className={cn(
        "bento-item-card h-full min-h-0 min-w-0 overflow-hidden rounded-(--bento-compact-radius) shadow-bento-item page-wide:rounded-(--bento-wide-radius)",
        isPublicLink ? "bento-link-view-frame surface-line" : undefined,
        isMediaDragHandle
          ? "bento-item-drag-handle cursor-grab active:cursor-grabbing"
          : undefined,
      )}
      style={style}
    >
      {children}
    </article>
  );
}
