import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoCommand } from "../../commands";
import {
  BentoOptionDraftField,
  getBentoItemValidationError,
} from "../shared/options";

type LinkItem = Extract<
  BentoItem,
  { type: "link" | "rss" | "spotify" | "tweet" }
>;

export function LinkOptions({
  item,
  onCommand,
}: Readonly<{
  item: LinkItem;
  onCommand: (command: BentoCommand) => void;
}>) {
  const commitUrl = (url: string | undefined) => {
    if (url === undefined) return "Enter a full HTTPS address.";
    const data =
      url === item.data.url && item.data.metadata !== undefined
        ? { url, metadata: item.data.metadata }
        : { url };
    const error = getBentoItemValidationError({ ...item, data });
    if (error !== undefined) return "Use a valid HTTPS URL.";

    switch (item.type) {
      case "link":
        onCommand({ type: "update-data", id: item.id, itemType: "link", data });
        break;
      case "rss":
        onCommand({ type: "update-data", id: item.id, itemType: "rss", data });
        break;
      case "spotify":
        onCommand({
          type: "update-data",
          id: item.id,
          itemType: "spotify",
          data,
        });
        break;
      case "tweet":
        onCommand({
          type: "update-data",
          id: item.id,
          itemType: "tweet",
          data,
        });
        break;
      default: {
        const exhaustiveItem: never = item;
        return exhaustiveItem;
      }
    }
    return null;
  };

  return (
    <BentoOptionDraftField
      id={`${item.id}-url`}
      key={`${item.id}-url:${item.data.url}`}
      label="URL"
      type="url"
      value={item.data.url}
      required
      description="Use a full HTTPS address."
      onCommit={commitUrl}
    />
  );
}
