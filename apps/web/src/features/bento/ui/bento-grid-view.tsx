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
      <div className="grid w-(--bento-compact-grid-width) min-w-0 auto-rows-(--bento-compact-row-height) grid-cols-(--bento-compact-grid-columns) gap-x-(--bento-compact-column-gap) gap-y-(--bento-compact-row-gap) page-wide:w-(--bento-wide-grid-width) page-wide:auto-rows-(--bento-wide-row-height) page-wide:grid-cols-(--bento-wide-grid-columns) page-wide:gap-x-(--bento-wide-column-gap) page-wide:gap-y-(--bento-wide-row-gap)">
        {items.map((item) => (
          <div
            key={item.id}
            className="col-(--bento-compact-column) row-(--bento-compact-row) page-wide:col-(--bento-wide-column) page-wide:row-(--bento-wide-row)"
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
