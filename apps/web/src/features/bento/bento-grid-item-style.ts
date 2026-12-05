import type { BentoItem } from "@foundly/domain/bento";
import type { CSSProperties } from "react";
import {
  getSizePresetDimensions,
  type BentoLayoutMode,
} from "@foundly/domain/bento-layout";

export const getBentoGridItemStyle = (
  item: BentoItem,
  mode: BentoLayoutMode,
): CSSProperties => {
  const position = item.layouts[mode];
  const { width, height } = getSizePresetDimensions(position.preset, mode);

  return {
    gridColumn: `${position.x + 1} / span ${width}`,
    gridRow: `${position.y + 1} / span ${height}`,
  };
};
