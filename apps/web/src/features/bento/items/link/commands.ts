import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoCommand } from "../../commands";

export type BentoLinkItem = Extract<
  BentoItem,
  { type: "link" | "rss" | "spotify" | "tweet" }
>;

export type BentoLinkData = BentoLinkItem["data"];

export const createLinkDataCommand = (
  item: BentoLinkItem,
  data: BentoLinkData,
): BentoCommand => {
  switch (item.type) {
    case "link":
      return { type: "update-data", id: item.id, itemType: "link", data };
    case "rss":
      return { type: "update-data", id: item.id, itemType: "rss", data };
    case "spotify":
      return { type: "update-data", id: item.id, itemType: "spotify", data };
    case "tweet":
      return { type: "update-data", id: item.id, itemType: "tweet", data };
    default: {
      const exhaustiveItem: never = item;
      return exhaustiveItem;
    }
  }
};
