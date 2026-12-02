import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement } from "react";
import { cn } from "@grabbin/ui/lib/utils";

type SectionItem = Extract<BentoItem, { type: "section" }>;

export function SectionContent({
  item,
  isEditing,
}: Readonly<{ item: SectionItem; isEditing: boolean }>): ReactElement {
  return (
    <div className="flex h-full min-h-12 items-center bg-secondary p-3">
      <h2
        className={cn(
          "w-full min-w-0 text-xl leading-snug font-semibold tracking-tight wrap-break-word",
          isEditing
            ? "bento-item-drag-handle cursor-grab active:cursor-grabbing"
            : undefined,
        )}
      >
        {item.data.title}
      </h2>
    </div>
  );
}
