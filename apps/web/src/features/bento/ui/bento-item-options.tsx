import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement } from "react";
import type { BentoCommand } from "../commands";
import { CalendlyOptions } from "../items/calendly/options";
import { LinkOptions } from "../items/link/options";
import { MapOptions } from "../items/map/options";
import { MediaOptions } from "../items/media/options";
import { TextOptions } from "../items/text/options";

type BentoItemOptionsProps = Readonly<{
  item: BentoItem;
  onCommand: (command: BentoCommand) => void;
}>;

export function getBentoItemOptions({
  item,
  onCommand,
}: BentoItemOptionsProps): ReactElement | null {
  switch (item.type) {
    case "media":
      return (
        <MediaOptions
          item={item}
          onCommand={onCommand}
        />
      );
    case "map":
      return <MapOptions item={item} />;
    case "section":
      return null;
    case "link":
    case "rss":
    case "spotify":
    case "tweet":
      return (
        <LinkOptions
          item={item}
          onCommand={onCommand}
        />
      );
    case "calendly":
      return (
        <CalendlyOptions
          item={item}
          onCommand={onCommand}
        />
      );
    case "text":
      return (
        <TextOptions
          item={item}
          onCommand={onCommand}
        />
      );
    default: {
      const exhaustiveItem: never = item;
      return exhaustiveItem;
    }
  }
}
