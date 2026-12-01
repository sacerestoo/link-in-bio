import type { BentoItem } from "@grabbin/domain/bento";
import type {
  BentoLayoutMode,
  BentoSizePreset,
} from "@grabbin/domain/bento-layout";

type BentoItemType = BentoItem["type"];
type BentoItemForType<Type extends BentoItemType> = Extract<
  BentoItem,
  { type: Type }
>;

type BentoItemDataCommand = {
  [ItemType in BentoItemType]: {
    type: "update-data";
    id: BentoItem["id"];
    itemType: ItemType;
    data: BentoItemForType<ItemType>["data"];
  };
}[BentoItemType];

type BentoItemStyleCommand = {
  [ItemType in BentoItemType]: {
    type: "update-style";
    id: BentoItem["id"];
    itemType: ItemType;
    style: BentoItemForType<ItemType>["style"];
  };
}[BentoItemType];

export type BentoCommand =
  | { type: "add"; item: BentoItem }
  | BentoItemDataCommand
  | BentoItemStyleCommand
  | {
      type: "apply-preset";
      id: BentoItem["id"];
      mode: BentoLayoutMode;
      preset: BentoSizePreset;
    }
  | {
      type: "replace-layout";
      id: BentoItem["id"];
      mode: BentoLayoutMode;
      layout: BentoItem["layouts"][BentoLayoutMode];
    }
  | { type: "delete"; id: BentoItem["id"] };
