import type { BentoItem } from "@grabbin/domain/bento";
import type { CSSProperties } from "react";
import {
  getSizePresetDimensions,
  type BentoLayoutMode,
} from "@grabbin/domain/bento-layout";

type BentoGridItemStyle = CSSProperties & {
  "--bento-compact-column": string;
  "--bento-compact-row": string;
  "--bento-wide-column": string;
  "--bento-wide-row": string;
};

export const getBentoGridItemStyle = (item: BentoItem): BentoGridItemStyle => {
  const getPosition = (mode: BentoLayoutMode) => {
    const position = item.layouts[mode];
    const { width, height } = getSizePresetDimensions(position.preset, mode);
    return {
      column: `${position.x + 1} / span ${width}`,
      row: `${position.y + 1} / span ${height}`,
    };
  };
  const compact = getPosition("compact");
  const wide = getPosition("wide");

  return {
    "--bento-compact-column": compact.column,
    "--bento-compact-row": compact.row,
    "--bento-wide-column": wide.column,
    "--bento-wide-row": wide.row,
  };
};
