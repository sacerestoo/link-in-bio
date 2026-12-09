import type { BentoItem } from "@foundly/domain/bento";
import type { ReactElement } from "react";
import {
  BENTO_GRID_CONFIG_BY_MODE,
  getBentoGridWidth,
  type BentoLayoutMode,
} from "@foundly/domain/bento-layout";
import { getBentoGridItemStyle } from "../bento-grid-item-style";
import { BentoGrid } from "./bento-grid";
import { BentoItemContent } from "./bento-item-content";
import { BentoItemViewFrame } from "./bento-item-view-frame";

type BentoGridViewProps = Readonly<{
  items: readonly BentoItem[];
  mode: BentoLayoutMode;
}>;

export function BentoGridView({
  items,
  mode,
}: BentoGridViewProps): ReactElement | null {
  const grid = BENTO_GRID_CONFIG_BY_MODE[mode];
  return (
    <BentoGrid className="flex-1">
      <div
        className="grid min-w-0"
        style={{
          width: getBentoGridWidth(mode),
          gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
          gridAutoRows: `${grid.rowHeight}px`,
          columnGap: grid.margin[0],
          rowGap: grid.margin[1],
        }}
      >
        {items.map((item, index) => (
          <div
            key={item.id}
            className="bento-item-enter"
            style={{
              ...getBentoGridItemStyle(item, mode),
              animationDelay: `${index * 100}ms`,
            }}
          >
            <BentoItemViewFrame
              item={item}
              mode={mode}
            >
              <BentoItemContent
                item={item}
                mode={mode}
              />
            </BentoItemViewFrame>
          </div>
        ))}
      </div>
    </BentoGrid>
  );
}
