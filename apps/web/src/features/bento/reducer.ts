import type { BentoItem } from "@grabbin/domain/bento";
import {
  BENTO_LAYOUT_MODES,
  bentoLayoutSchema,
  getAllowedSizePresets,
  type BentoLayoutMode,
} from "@grabbin/domain/bento-layout";
import isEqual from "es-toolkit/compat/isEqual";
import * as v from "valibot";
import type { BentoCommand } from "./commands";
import { applyBentoLayout, compactBentoLayout } from "./layout";

type BentoItemDataCommand = Extract<BentoCommand, { type: "update-data" }>;
type BentoItemStyleCommand = Extract<BentoCommand, { type: "update-style" }>;

const updateItem = (
  items: readonly BentoItem[],
  id: BentoItem["id"],
  onUpdate: (item: BentoItem) => BentoItem,
): readonly BentoItem[] => {
  const updatedItems = items.map((item) =>
    item.id === id ? onUpdate(item) : item,
  );

  return updatedItems.every((item, index) => item === items[index])
    ? items
    : updatedItems;
};

const hasValidLayout = (items: readonly BentoItem[]): boolean =>
  v.safeParse(
    bentoLayoutSchema,
    items.map(({ id, type, layouts }) => ({ id, type, layouts })),
  ).success;

const compactItems = (
  items: readonly BentoItem[],
  modes: readonly BentoLayoutMode[],
): readonly BentoItem[] | undefined => {
  let nextItems = items;
  for (const mode of modes) {
    const layout = compactBentoLayout(nextItems, mode);
    if (layout === undefined) return undefined;

    const updatedItems = applyBentoLayout(nextItems, mode, layout);
    if (updatedItems === undefined) return undefined;
    nextItems = updatedItems;
  }

  return hasValidLayout(nextItems) ? nextItems : undefined;
};

const updateItemData = (
  item: BentoItem,
  command: BentoItemDataCommand,
): BentoItem => {
  // The switch keeps each item's data type correlated with command.itemType.
  switch (item.type) {
    case "text":
      if (command.itemType !== item.type || isEqual(item.data, command.data))
        return item;
      return { ...item, data: command.data };
    case "media":
      if (command.itemType !== item.type || isEqual(item.data, command.data))
        return item;
      return { ...item, data: command.data };
    case "map":
      if (command.itemType !== item.type || isEqual(item.data, command.data))
        return item;
      return { ...item, data: command.data };
    case "section":
      if (command.itemType !== item.type || isEqual(item.data, command.data))
        return item;
      return { ...item, data: command.data };
    case "link":
      if (command.itemType !== item.type || isEqual(item.data, command.data))
        return item;
      return { ...item, data: command.data };
    case "calendly":
      if (command.itemType !== item.type || isEqual(item.data, command.data))
        return item;
      return { ...item, data: command.data };
    case "rss":
      if (command.itemType !== item.type || isEqual(item.data, command.data))
        return item;
      return { ...item, data: command.data };
    case "spotify":
      if (command.itemType !== item.type || isEqual(item.data, command.data))
        return item;
      return { ...item, data: command.data };
    case "tweet":
      if (command.itemType !== item.type || isEqual(item.data, command.data))
        return item;
      return { ...item, data: command.data };
    default: {
      const exhaustiveItem: never = item;
      return exhaustiveItem;
    }
  }
};

const updateItemStyle = (
  item: BentoItem,
  command: BentoItemStyleCommand,
): BentoItem => {
  // Keep item.style correlated with the matching command variant.
  switch (item.type) {
    case "text":
      if (command.itemType !== item.type || isEqual(item.style, command.style))
        return item;
      return { ...item, style: command.style };
    case "media":
      if (command.itemType !== item.type || isEqual(item.style, command.style))
        return item;
      return { ...item, style: command.style };
    case "map":
      if (command.itemType !== item.type || isEqual(item.style, command.style))
        return item;
      return { ...item, style: command.style };
    case "section":
      if (command.itemType !== item.type || isEqual(item.style, command.style))
        return item;
      return { ...item, style: command.style };
    case "link":
      if (command.itemType !== item.type || isEqual(item.style, command.style))
        return item;
      return { ...item, style: command.style };
    case "calendly":
      if (command.itemType !== item.type || isEqual(item.style, command.style))
        return item;
      return { ...item, style: command.style };
    case "rss":
      if (command.itemType !== item.type || isEqual(item.style, command.style))
        return item;
      return { ...item, style: command.style };
    case "spotify":
      if (command.itemType !== item.type || isEqual(item.style, command.style))
        return item;
      return { ...item, style: command.style };
    case "tweet":
      if (command.itemType !== item.type || isEqual(item.style, command.style))
        return item;
      return { ...item, style: command.style };
    default: {
      const exhaustiveItem: never = item;
      return exhaustiveItem;
    }
  }
};

export const reduceBentoItems = (
  items: readonly BentoItem[],
  command: BentoCommand,
): readonly BentoItem[] => {
  switch (command.type) {
    case "add":
      if (items.some((item) => item.id === command.item.id)) return items;
      return (
        compactItems([...items, command.item], BENTO_LAYOUT_MODES) ?? items
      );
    case "update-data":
      return updateItem(items, command.id, (item) =>
        updateItemData(item, command),
      );
    case "update-style":
      return updateItem(items, command.id, (item) =>
        updateItemStyle(item, command),
      );
    case "apply-preset": {
      const updatedItems = updateItem(items, command.id, (item) => {
        if (
          !getAllowedSizePresets(item.type).includes(command.preset) ||
          item.layouts[command.mode].preset === command.preset
        )
          return item;

        const updatedItem = {
          ...item,
          layouts: {
            ...item.layouts,
            [command.mode]: {
              ...item.layouts[command.mode],
              preset: command.preset,
            },
          },
        };

        if (
          updatedItem.type !== "media" ||
          updatedItem.style.crop?.[command.mode] === undefined
        )
          return updatedItem;

        return {
          ...updatedItem,
          style: {
            ...updatedItem.style,
            crop: {
              ...updatedItem.style.crop,
              [command.mode]: undefined,
            },
          },
        };
      });
      if (updatedItems === items) return items;
      return compactItems(updatedItems, [command.mode]) ?? items;
    }
    case "replace-layout": {
      const updatedItems = applyBentoLayout(
        items,
        command.mode,
        command.layout,
      );
      if (updatedItems === undefined || updatedItems === items) return items;
      return hasValidLayout(updatedItems) ? updatedItems : items;
    }
    case "delete": {
      if (!items.some((item) => item.id === command.id)) return items;
      return (
        compactItems(
          items.filter((item) => item.id !== command.id),
          BENTO_LAYOUT_MODES,
        ) ?? items
      );
    }
    default: {
      const exhaustiveCommand: never = command;
      return exhaustiveCommand;
    }
  }
};
