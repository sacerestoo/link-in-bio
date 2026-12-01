import type { BentoItem } from "@grabbin/domain/bento";
import {
  BENTO_TEXT_ALIGNMENTS,
  BENTO_VERTICAL_ALIGNMENTS,
} from "@grabbin/domain/bento-text";
import type { BentoCommand } from "../../commands";
import {
  BentoOptionDraftField,
  BentoOptionSelect,
  BentoOptionTextarea,
  getBentoItemValidationError,
} from "../shared/options";

type TextItem = Extract<BentoItem, { type: "text" }>;

export function TextOptions({
  item,
  onCommand,
}: Readonly<{
  item: TextItem;
  onCommand: (command: BentoCommand) => void;
}>) {
  const commitStyle = (style: TextItem["style"]) => {
    const error = getBentoItemValidationError({ ...item, style });
    if (error !== undefined) return error;
    onCommand({ type: "update-style", id: item.id, itemType: "text", style });
    return null;
  };
  const commitUrl = (url: string | undefined) => {
    const data = { ...item.data, url };
    const error = getBentoItemValidationError({ ...item, data });
    if (error !== undefined) return "Use a valid HTTPS URL.";
    onCommand({ type: "update-data", id: item.id, itemType: "text", data });
    return null;
  };

  return (
    <div className="flex flex-col gap-4">
      <BentoOptionTextarea
        id={`${item.id}-text`}
        label="Text"
        value={item.data.text}
        onValueChange={(text) => {
          onCommand({
            type: "update-data",
            id: item.id,
            itemType: "text",
            data: { ...item.data, text },
          });
        }}
      />
      <BentoOptionDraftField
        id={`${item.id}-url`}
        key={`${item.id}-url:${item.data.url ?? ""}`}
        label="Link URL"
        type="url"
        value={item.data.url}
        description="Use a full HTTPS address."
        onCommit={commitUrl}
      />
      <BentoOptionSelect
        id={`${item.id}-text-align`}
        label="Text alignment"
        value={item.style.textAlign ?? "left"}
        options={BENTO_TEXT_ALIGNMENTS.map((value) => ({
          value,
          label: `${value.charAt(0).toUpperCase()}${value.slice(1)}`,
        }))}
        onValueChange={(textAlign) => {
          const alignment = BENTO_TEXT_ALIGNMENTS.find(
            (value) => value === textAlign,
          );
          if (alignment === undefined) return;
          commitStyle({ ...item.style, textAlign: alignment });
        }}
      />
      <BentoOptionSelect
        id={`${item.id}-vertical-align`}
        label="Vertical alignment"
        value={item.style.verticalAlign ?? "center"}
        options={BENTO_VERTICAL_ALIGNMENTS.map((value) => ({
          value,
          label: `${value.charAt(0).toUpperCase()}${value.slice(1)}`,
        }))}
        onValueChange={(verticalAlign) => {
          const alignment = BENTO_VERTICAL_ALIGNMENTS.find(
            (value) => value === verticalAlign,
          );
          if (alignment === undefined) return;
          commitStyle({
            ...item.style,
            verticalAlign: alignment,
          });
        }}
      />
      <BentoOptionDraftField
        id={`${item.id}-background-color`}
        key={`${item.id}-background:${item.style.backgroundColor ?? ""}`}
        label="Background color"
        value={item.style.backgroundColor}
        placeholder="#f2f2f2 or bg-secondary"
        onCommit={(backgroundColor) =>
          commitStyle({ ...item.style, backgroundColor })
        }
      />
    </div>
  );
}
