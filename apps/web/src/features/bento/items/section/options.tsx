import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoCommand } from "../../commands";
import { BentoOptionTextField } from "../shared/options";

type SectionItem = Extract<BentoItem, { type: "section" }>;

export function SectionOptions({
  item,
  onCommand,
}: Readonly<{
  item: SectionItem;
  onCommand: (command: BentoCommand) => void;
}>) {
  return (
    <BentoOptionTextField
      id={`${item.id}-title`}
      label="Title"
      value={item.data.title}
      onValueChange={(title) => {
        onCommand({
          type: "update-data",
          id: item.id,
          itemType: "section",
          data: { title },
        });
      }}
    />
  );
}
