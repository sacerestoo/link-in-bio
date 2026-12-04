import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement } from "react";
import type { BentoCommand } from "../commands";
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
      return null;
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
