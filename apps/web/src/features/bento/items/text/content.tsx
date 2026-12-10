import type { BentoItem } from "@foundly/domain/bento";
import type { BentoLayoutMode } from "@foundly/domain/bento-layout";
import {
  getDefaultVerticalAlignment,
  getTextAreaVerticalAlignmentClassName,
  getTextBackgroundStyle,
  getTextForegroundColor,
  getVerticalAlignmentClassName,
  TEXT_LINE_HEIGHT_BY_PRESET,
} from "@foundly/domain/bento-text";
import { Button } from "@foundly/ui/components/button";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import { cn } from "@foundly/ui/lib/utils";
import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import { useState, type CSSProperties, type ReactElement } from "react";
import type { BentoCommand } from "../../commands";

type TextItem = Extract<BentoItem, { type: "text" }>;
type TextContentProps = Readonly<{
  item: TextItem;
  mode: BentoLayoutMode;
  isEditing: boolean;
  onCommand?: (command: BentoCommand) => void;
}>;
type TextContentStyle = CSSProperties & {
  "--bento-line-height": string;
};
type TextDraftState = Readonly<{ source: string; value: string }>;

export function TextContent({
  item,
  mode,
  isEditing,
  onCommand,
}: TextContentProps): ReactElement {
  const textAlign = item.style.textAlign ?? "left";
  const verticalAlign =
    item.style.verticalAlign ??
    getDefaultVerticalAlignment(item.layouts[mode].preset);
  const style: TextContentStyle = {
    ...getTextBackgroundStyle(item.style.backgroundColor),
    textAlign,
    "--bento-line-height": `${TEXT_LINE_HEIGHT_BY_PRESET[item.layouts[mode].preset]}px`,
    color: getTextForegroundColor(item.style.backgroundColor),
  };

  return (
    <div
      className={cn(
        "image-outline surface-line relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[inherit] bg-background p-4 text-xl leading-(--bento-line-height) font-normal",
        getVerticalAlignmentClassName(verticalAlign),
        isEditing
          ? "bento-item-drag-handle cursor-grab active:cursor-grabbing"
          : "",
      )}
      style={style}
    >
      <TextContentBody
        item={item}
        isEditing={isEditing && onCommand !== undefined}
        textAlign={textAlign}
        verticalAlign={verticalAlign}
        onCommand={onCommand}
      />
      <TextLink item={item} />
    </div>
  );
}

function TextContentBody({
  item,
  isEditing,
  textAlign,
  verticalAlign,
  onCommand,
}: Readonly<{
  item: TextItem;
  isEditing: boolean;
  textAlign: TextItem["style"]["textAlign"];
  verticalAlign: ReturnType<typeof getDefaultVerticalAlignment>;
  onCommand?: TextContentProps["onCommand"];
}>): ReactElement {
  const [draft, setDraft] = useState<TextDraftState>(() => ({
    source: item.data.text,
    value: item.data.text,
  }));
  const text = draft.source === item.data.text ? draft.value : item.data.text;

  return (
    <PermissionGate
      allowed={isEditing}
      whenAllowed={
        <textarea
          aria-label="Text content"
          autoFocus={item.data.text.length === 0}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          data-bento-item-drag-cancel="true"
          className={cn(
            "h-full min-h-0 w-full flex-1 resize-none overflow-y-auto overscroll-contain border-0 bg-transparent p-0 wrap-break-word whitespace-pre-wrap text-current outline-none placeholder:text-current/45 focus-visible:ring-0",
            getTextAreaVerticalAlignmentClassName(verticalAlign),
          )}
          placeholder="Add note..."
          rows={1}
          style={{ textAlign }}
          value={text}
          onChange={(event) => {
            setDraft({
              source: item.data.text,
              value: event.currentTarget.value,
            });
          }}
          onBlur={() => {
            if (text === item.data.text) return;
            onCommand?.({
              type: "update-data",
              id: item.id,
              itemType: "text",
              data: { ...item.data, text },
            });
          }}
        />
      }
      whenDenied={
        <p className="min-h-0 w-full min-w-0 overflow-y-auto overscroll-contain wrap-break-word whitespace-pre-wrap">
          {item.data.text}
        </p>
      }
    />
  );
}

function TextLink({ item }: Readonly<{ item: TextItem }>): ReactElement {
  return (
    <PermissionGate
      allowed={item.data.url !== undefined}
      whenAllowed={
        <Button
          nativeButton={false}
          size="icon"
          className="pointer-events-auto absolute right-4 bottom-4 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-item-action text-background transition-colors hover:bg-item-action/90 focus-visible:outline-2 focus-visible:outline-ring"
          render={
            <a
              href={item.data.url}
              target="_blank"
              rel="noreferrer"
              aria-label="Open text link"
              data-bento-item-drag-cancel="true"
            />
          }
        >
          <ArrowUpRight
            aria-hidden="true"
            className="size-4"
          />
        </Button>
      }
    />
  );
}
