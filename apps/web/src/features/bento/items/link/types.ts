import type { LinkView } from "@foundly/contracts/link-view";
import type { ScrapperMetadataResponse } from "@foundly/contracts/metadata";
import type { BentoItem } from "@foundly/domain/bento";
import type { BENTO_BLOCK_SIZE_PRESETS } from "@foundly/domain/bento-layout";
import type { Handle } from "@foundly/domain/page";
import type { BentoCommand } from "../../commands";

export type LinkItem = Extract<BentoItem, { type: "link" }>;
export type LinkCardPreset = (typeof BENTO_BLOCK_SIZE_PRESETS.link)[number];
export type LinkMediaPreset = Extract<
  LinkCardPreset,
  "landscape" | "portrait" | "squareLarge"
>;

export type LinkPresetProps = Readonly<{
  item: LinkItem;
  metadata: ScrapperMetadataResponse | undefined;
  view: LinkView;
  isEditing: boolean;
  handle?: Handle;
  onCommand?: (command: BentoCommand) => void;
}>;
