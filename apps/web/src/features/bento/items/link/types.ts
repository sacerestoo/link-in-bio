import type { ScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import type { BentoItem } from "@grabbin/domain/bento";
import type { BENTO_BLOCK_SIZE_PRESETS } from "@grabbin/domain/bento-layout";
import type { Handle } from "@grabbin/domain/page";
import type { BentoCommand } from "../../commands";

export type LinkItem = Extract<BentoItem, { type: "link" }>;
export type LinkCardPreset = (typeof BENTO_BLOCK_SIZE_PRESETS.link)[number];

export type LinkPresetProps = Readonly<{
  item: LinkItem;
  metadata: ScrapperMetadataResponse | undefined;
  isEditing: boolean;
  handle?: Handle;
  onCommand?: (command: BentoCommand) => void;
}>;
