import type { BentoItem } from "@foundly/domain/bento";
import type { Layout } from "react-grid-layout";
import {
  BENTO_COLUMNS_BY_MODE,
  BENTO_LAYOUT_MODES,
  getSizePresetDimensions,
  type BentoLayoutMode,
} from "@foundly/domain/bento-layout";
import { bottom, collides, moveElement } from "react-grid-layout/core";
import { fastVerticalCompactor } from "react-grid-layout/extras";
import type { BentoLayoutPosition } from "./commands";

export const mapBentoItemsToGridLayout = (
  items: readonly BentoItem[],
  mode: BentoLayoutMode,
): Layout =>
  items.map((item) => {
    const position = item.layouts[mode];
    const { width, height } = getSizePresetDimensions(position.preset, mode);

    return {
      i: item.id,
      x: position.x,
      y: position.y,
      w: width,
      h: height,
    };
  });

const findFirstAvailablePosition = (
  layout: Layout,
  item: Pick<Layout[number], "i" | "w" | "h">,
  columns: number,
): Pick<Layout[number], "x" | "y"> | undefined => {
  const lastAvailableRow = bottom(layout);
  for (let y = 0; y <= lastAvailableRow; y++) {
    for (let x = 0; x <= columns - item.w; x++) {
      const candidate = { ...item, x, y };
      if (layout.every((entry) => !collides(candidate, entry))) return { x, y };
    }
  }
  return undefined;
};

export const placeBentoItem = (
  items: readonly BentoItem[],
  item: BentoItem,
): BentoItem | undefined => {
  let placedItem = item;
  for (const mode of BENTO_LAYOUT_MODES) {
    const { width, height } = getSizePresetDimensions(
      item.layouts[mode].preset,
      mode,
    );
    const position = findFirstAvailablePosition(
      mapBentoItemsToGridLayout(items, mode),
      { i: item.id, w: width, h: height },
      BENTO_COLUMNS_BY_MODE[mode],
    );
    if (position === undefined) return undefined;

    placedItem = {
      ...placedItem,
      layouts: {
        ...placedItem.layouts,
        [mode]: { ...placedItem.layouts[mode], ...position },
      },
    };
  }
  return placedItem;
};

export const compactGridLayout = (
  layout: Layout,
  mode: BentoLayoutMode,
): Layout => fastVerticalCompactor.compact(layout, BENTO_COLUMNS_BY_MODE[mode]);

export const compactBentoPresetChange = (
  currentItems: readonly BentoItem[],
  nextItems: readonly BentoItem[],
  mode: BentoLayoutMode,
  id: BentoItem["id"],
): readonly BentoItem[] | undefined => {
  const columns = BENTO_COLUMNS_BY_MODE[mode];
  const currentLayout = mapBentoItemsToGridLayout(currentItems, mode);
  const nextLayout = mapBentoItemsToGridLayout(nextItems, mode);
  const currentItem = currentLayout.find((item) => item.i === id);
  const nextItem = nextLayout.find((item) => item.i === id);
  if (currentItem === undefined || nextItem === undefined) return undefined;

  const layout =
    nextItem.w > currentItem.w && nextItem.x + nextItem.w > columns
      ? moveElement(
          nextLayout,
          nextItem,
          columns - nextItem.w,
          nextItem.y,
          true,
          false,
          fastVerticalCompactor.type,
          columns,
          fastVerticalCompactor.allowOverlap,
        )
      : nextLayout;

  const positions = mapGridLayoutToBentoLayout(
    nextItems,
    mode,
    compactGridLayout(layout, mode),
  );
  if (positions === undefined) return undefined;

  return applyBentoLayout(nextItems, mode, positions);
};

export const mapGridLayoutToBentoLayout = (
  items: readonly BentoItem[],
  mode: BentoLayoutMode,
  layout: Layout,
): readonly BentoLayoutPosition[] | undefined => {
  const itemById = new Map(items.map((item) => [item.id, item] as const));
  if (itemById.size !== items.length || layout.length !== items.length)
    return undefined;

  const layoutIds = new Set(layout.map((entry) => entry.i));
  if (layoutIds.size !== layout.length) return undefined;

  const positions: BentoLayoutPosition[] = [];
  for (const { i, x, y, w, h } of layout) {
    const item = itemById.get(i);
    if (item === undefined) return undefined;

    const preset = item.layouts[mode].preset;
    const dimensions = getSizePresetDimensions(preset, mode);
    if (w !== dimensions.width || h !== dimensions.height) return undefined;

    positions.push({ id: item.id, x, y, preset });
  }
  return positions;
};

export const applyBentoLayout = (
  items: readonly BentoItem[],
  mode: BentoLayoutMode,
  layout: readonly BentoLayoutPosition[],
): readonly BentoItem[] | undefined => {
  const positionsById = new Map(
    layout.map((position) => [position.id, position] as const),
  );
  if (
    positionsById.size !== layout.length ||
    positionsById.size !== items.length ||
    items.some((item) => {
      const position = positionsById.get(item.id);
      return (
        position === undefined || position.preset !== item.layouts[mode].preset
      );
    })
  )
    return undefined;

  const updatedItems = items.map((item) => {
    const position = positionsById.get(item.id);
    if (position === undefined) return item;

    const current = item.layouts[mode];
    if (
      current.x === position.x &&
      current.y === position.y &&
      current.preset === position.preset
    )
      return item;

    return {
      ...item,
      layouts: {
        ...item.layouts,
        [mode]: {
          x: position.x,
          y: position.y,
          preset: position.preset,
        },
      },
    };
  });
  return updatedItems.every((item, index) => item === items[index])
    ? items
    : updatedItems;
};

export const compactBentoLayout = (
  items: readonly BentoItem[],
  mode: BentoLayoutMode,
): readonly BentoLayoutPosition[] | undefined =>
  mapGridLayoutToBentoLayout(
    items,
    mode,
    compactGridLayout(mapBentoItemsToGridLayout(items, mode), mode),
  );
