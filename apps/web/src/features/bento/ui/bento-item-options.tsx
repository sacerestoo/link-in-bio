import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoLayoutMode } from "@grabbin/domain/bento-layout";
import type { ReactElement } from "react";
import type { BentoCommand } from "../commands";
import { CalendlyOptions } from "../items/calendly/options";
import { LinkOptions } from "../items/link/options";
import { MediaOptions } from "../items/media/options";
import { SectionOptions } from "../items/section/options";
import { TextOptions } from "../items/text/options";

type BentoItemOptionsProps = Readonly<{
  item: BentoItem;
  mode: BentoLayoutMode;
  onCommand: (command: BentoCommand) => void;
  onResolveMediaUrl: (objectKey: string) => string | undefined;
}>;

export function getBentoItemOptions({
  item,
  mode,
  onCommand,
  onResolveMediaUrl,
}: BentoItemOptionsProps): ReactElement | null {
  switch (item.type) {
    case "section":
      return (
        <SectionOptions
          item={item}
          onCommand={onCommand}
        />
      );
    case "media":
      return (
        <MediaOptions
          item={item}
          mode={mode}
          onCommand={onCommand}
          onResolveMediaUrl={onResolveMediaUrl}
        />
      );
    case "map":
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
