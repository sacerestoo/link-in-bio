import type { BentoItem } from "@grabbin/domain/bento";
import {
  getDefaultVerticalAlignment,
  getTextAreaVerticalAlignmentClassName,
  getTextBackgroundStyle,
  getTextForegroundColor,
  getVerticalAlignmentClassName,
  TEXT_LINE_HEIGHT_BY_PRESET,
} from "@grabbin/domain/bento-text";
import { Button } from "@grabbin/ui/components/button";
import { PermissionGate } from "@grabbin/ui/components/permission-gate";
import { cn } from "@grabbin/ui/lib/utils";
import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import { useState, type CSSProperties, type ReactElement } from "react";
import type { BentoCommand } from "../../commands";

type TextItem = Extract<BentoItem, { type: "text" }>;
type TextContentProps = Readonly<{
  item: TextItem;
  isEditing: boolean;
  onCommand?: (command: BentoCommand) => void;
}>;
type TextContentStyle = CSSProperties & {
  "--bento-compact-line-height": string;
  "--bento-wide-line-height": string;
};
type TextDraftState = Readonly<{ source: string; value: string }>;

export function TextContent({
  item,
  isEditing,
  onCommand,
}: TextContentProps): ReactElement {
  const textAlign = item.style.textAlign ?? "left";
  const compactVerticalAlign =
    item.style.verticalAlign ??
    getDefaultVerticalAlignment(item.layouts.compact.preset);
  const wideVerticalAlign =
    item.style.verticalAlign ??
    getDefaultVerticalAlignment(item.layouts.wide.preset);
  const style: TextContentStyle = {
    ...getTextBackgroundStyle(item.style.backgroundColor),
    textAlign,
    "--bento-compact-line-height": `${TEXT_LINE_HEIGHT_BY_PRESET[item.layouts.compact.preset]}px`,
    "--bento-wide-line-height": `${TEXT_LINE_HEIGHT_BY_PRESET[item.layouts.wide.preset]}px`,
    color: getTextForegroundColor(item.style.backgroundColor),
  };

  return (
    <div
      className={cn(
        "image-outline surface-line relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[inherit] p-4 text-xl leading-(--bento-compact-line-height) font-normal page-wide:leading-(--bento-wide-line-height)",
        getVerticalAlignmentClassName(compactVerticalAlign, wideVerticalAlign),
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
        compactVerticalAlign={compactVerticalAlign}
        wideVerticalAlign={wideVerticalAlign}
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
  compactVerticalAlign,
  wideVerticalAlign,
  onCommand,
}: Readonly<{
  item: TextItem;
  isEditing: boolean;
  textAlign: TextItem["style"]["textAlign"];
  compactVerticalAlign: ReturnType<typeof getDefaultVerticalAlignment>;
  wideVerticalAlign: ReturnType<typeof getDefaultVerticalAlignment>;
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
            getTextAreaVerticalAlignmentClassName(
              compactVerticalAlign,
              wideVerticalAlign,
            ),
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
        <p className="w-full min-w-0 wrap-break-word whitespace-pre-wrap">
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
