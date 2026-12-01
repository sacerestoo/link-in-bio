import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement } from "react";
import { BentoGrid } from "./bento-grid";
import { getBentoGridItemStyle } from "./bento-grid-item-style";
import { BentoItemContent } from "./bento-item-content";
import { BentoItemViewFrame } from "./bento-item-view-frame";

type BentoGridViewProps = Readonly<{
  items: readonly BentoItem[];
  mapboxAccessToken?: string;
  onResolveMediaUrl: (objectKey: string) => string | undefined;
}>;

export function BentoGridView({
  items,
  mapboxAccessToken,
  onResolveMediaUrl,
}: BentoGridViewProps): ReactElement | null {
  return (
    <BentoGrid>
      <div className="grid min-w-0 auto-rows-[minmax(3rem,auto)] grid-cols-2 gap-3 page-wide:auto-rows-[minmax(3.5rem,auto)] page-wide:grid-cols-4 page-wide:gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="[grid-column:var(--bento-compact-column)] [grid-row:var(--bento-compact-row)] page-wide:[grid-column:var(--bento-wide-column)] page-wide:[grid-row:var(--bento-wide-row)]"
            style={getBentoGridItemStyle(item)}
          >
            <BentoItemViewFrame item={item}>
              <BentoItemContent
                item={item}
                mode="responsive"
                mapboxAccessToken={mapboxAccessToken}
                onResolveMediaUrl={onResolveMediaUrl}
              />
            </BentoItemViewFrame>
          </div>
        ))}
      </div>
    </BentoGrid>
  );
}
