import type { BentoItem } from "@foundly/domain/bento";
import type { BentoLayoutMode } from "@foundly/domain/bento-layout";
import type { Handle } from "@foundly/domain/page";
import type { ReactElement } from "react";
import type { BentoCommand } from "../commands";
import { LinkContent } from "../items/link/content";
import { MapContent } from "../items/map/content";
import { MediaContent } from "../items/media/content";
import { SectionContent } from "../items/section/content";
import { TextContent } from "../items/text/content";

type BentoItemContentProps = Readonly<{
  item: BentoItem;
  handle?: Handle;
  mode: BentoLayoutMode;
  isEditing?: boolean;
  onCommand?: (command: BentoCommand) => void;
}>;

export function BentoItemContent({
  item,
  handle,
  mode,
  isEditing = false,
  onCommand,
}: BentoItemContentProps): ReactElement {
  switch (item.type) {
    case "section":
      return (
        <SectionContent
          item={item}
          isEditing={isEditing}
          onCommand={onCommand}
        />
      );
    case "media":
      return (
        <MediaContent
          item={item}
          mode={mode}
          isEditing={isEditing}
          onCommand={onCommand}
        />
      );
    case "map":
      return (
        <MapContent
          item={item}
          mode={mode}
          isEditing={isEditing}
          onCommand={onCommand}
        />
      );
    case "link":
      return (
        <LinkContent
          item={item}
          mode={mode}
          isEditing={isEditing}
          handle={handle}
          onCommand={onCommand}
        />
      );
    case "text":
      return (
        <TextContent
          item={item}
          mode={mode}
          isEditing={isEditing}
          onCommand={onCommand}
        />
      );
    default: {
      const exhaustiveItem: never = item;
      return exhaustiveItem;
    }
  }
}
