import type { BentoItem } from "@grabbin/domain/bento";
import {
  getAllowedSizePresets,
  type BentoLayoutMode,
} from "@grabbin/domain/bento-layout";
import isEqual from "es-toolkit/compat/isEqual";
import type { BentoCommand } from "./commands";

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

const hasSamePosition = (
  first: BentoItem["layouts"][BentoLayoutMode],
  second: BentoItem["layouts"][BentoLayoutMode],
): boolean =>
  first.x === second.x &&
  first.y === second.y &&
  first.preset === second.preset;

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
      return items.some((item) => item.id === command.item.id)
        ? items
        : [...items, command.item];
    case "update-data":
      return updateItem(items, command.id, (item) =>
        updateItemData(item, command),
      );
    case "update-style":
      return updateItem(items, command.id, (item) =>
        updateItemStyle(item, command),
      );
    case "apply-preset":
      return updateItem(items, command.id, (item) => {
        if (
          !getAllowedSizePresets(item.type).includes(command.preset) ||
          item.layouts[command.mode].preset === command.preset
        )
          return item;

        return {
          ...item,
          layouts: {
            ...item.layouts,
            [command.mode]: {
              ...item.layouts[command.mode],
              preset: command.preset,
            },
          },
        };
      });
    case "replace-layout":
      return updateItem(items, command.id, (item) => {
        if (hasSamePosition(item.layouts[command.mode], command.layout))
          return item;

        return {
          ...item,
          layouts: { ...item.layouts, [command.mode]: command.layout },
        };
      });
    case "delete": {
      const hasItemToDelete = items.some((item) => item.id === command.id);
      return hasItemToDelete
        ? items.filter((item) => item.id !== command.id)
        : items;
    }
    default: {
      const exhaustiveCommand: never = command;
      return exhaustiveCommand;
    }
  }
};
