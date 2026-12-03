import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoLayoutMode } from "@grabbin/domain/bento-layout";
import type { ReactElement } from "react";
import type { BentoCommand } from "../commands";
import { CalendlyContent } from "../items/calendly/content";
import { LinkContent } from "../items/link/content";
import { MapContent } from "../items/map/content";
import { MediaContent } from "../items/media/content";
import { SectionContent } from "../items/section/content";
import { TextContent } from "../items/text/content";

type BentoItemContentProps = Readonly<{
  item: BentoItem;
  mode?: BentoLayoutMode | "responsive";
  isEditing?: boolean;
  onCommand?: (command: BentoCommand) => void;
}>;

export function BentoItemContent({
  item,
  mode = "responsive",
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
    case "rss":
    case "spotify":
    case "tweet":
      return (
        <LinkContent
          item={item}
          isEditing={isEditing}
        />
      );
    case "calendly":
      return (
        <CalendlyContent
          item={item}
          isEditing={isEditing}
        />
      );
    case "text":
      return (
        <TextContent
          item={item}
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
