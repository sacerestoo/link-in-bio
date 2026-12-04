import { parseBentoItem, type BentoItem } from "@grabbin/domain/bento";
import type { BentoCommand } from "../../commands";

export type BentoLinkItem = Extract<BentoItem, { type: "link" }>;

export const createLinkDataCommand = (
  item: BentoLinkItem,
  data: unknown,
): BentoCommand => {
  const updatedItem = parseBentoItem({ ...item, data });
  if (updatedItem.type !== "link")
    throw new TypeError("Expected a Bento link item.");

  return {
    type: "update-data",
    id: updatedItem.id,
    itemType: "link",
    data: updatedItem.data,
  };
};
