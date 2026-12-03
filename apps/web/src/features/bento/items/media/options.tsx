import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement } from "react";
import type { BentoCommand } from "../../commands";
import { BentoLinkControl } from "../shared/link-control";

type MediaItem = Extract<BentoItem, { type: "media" }>;

type MediaOptionsProps = Readonly<{
  item: MediaItem;
  onCommand: (command: BentoCommand) => void;
}>;

export function MediaOptions({
  item,
  onCommand,
}: MediaOptionsProps): ReactElement {
  return (
    <BentoLinkControl
      label="Media"
      value={item.data.url ?? ""}
      onCommit={(url) => {
        onCommand({
          type: "update-data",
          id: item.id,
          itemType: "media",
          data: { ...item.data, url },
        });
        return url;
      }}
    />
  );
}
