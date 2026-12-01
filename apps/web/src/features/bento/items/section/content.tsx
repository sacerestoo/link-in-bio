import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement } from "react";

type SectionItem = Extract<BentoItem, { type: "section" }>;

export function SectionContent({
  item,
}: Readonly<{ item: SectionItem }>): ReactElement {
  return (
    <div className="flex h-full min-h-12 items-center bg-secondary p-3">
      <h2 className="w-full min-w-0 text-xl leading-snug font-semibold tracking-tight wrap-break-word">
        {item.data.title}
      </h2>
    </div>
  );
}
