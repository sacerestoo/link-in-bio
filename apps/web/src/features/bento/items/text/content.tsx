import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoSizePreset } from "@grabbin/domain/bento-layout";
import type { CSSProperties, ReactElement } from "react";
import { getTextBackgroundStyle } from "@grabbin/domain/bento-text-background";
import { cn } from "@grabbin/ui/lib/utils";
import ArrowUpRight from "lucide-react/icons/arrow-up-right";

type TextItem = Extract<BentoItem, { type: "text" }>;
type TextContentProps = Readonly<{
  item: TextItem;
  isEditing: boolean;
}>;

type TextContentStyle = CSSProperties & {
  "--bento-compact-line-height": string;
  "--bento-wide-line-height": string;
};

const TEXT_LINE_HEIGHT_BY_PRESET: Record<BentoSizePreset, number> = {
  fullBanner: 32,
  halfBanner: 40,
  squareSmall: 35.5,
  landscape: 35.5,
  squareLarge: 36,
  portrait: 36,
};

export function TextContent({
  item,
  isEditing,
}: TextContentProps): ReactElement {
  const textAlign = item.style.textAlign ?? "left";
  const verticalAlign = item.style.verticalAlign ?? "center";
  const compactLineHeight =
    TEXT_LINE_HEIGHT_BY_PRESET[item.layouts.compact.preset];
  const wideLineHeight = TEXT_LINE_HEIGHT_BY_PRESET[item.layouts.wide.preset];
  const style: TextContentStyle = {
    ...getTextBackgroundStyle(item.style.backgroundColor),
    textAlign,
    "--bento-compact-line-height": `${compactLineHeight}px`,
    "--bento-wide-line-height": `${wideLineHeight}px`,
    justifyContent:
      verticalAlign === "top"
        ? "flex-start"
        : verticalAlign === "bottom"
          ? "flex-end"
          : "center",
  };

  return (
    <div
      className="relative flex h-full min-h-0 min-w-0 flex-col items-center overflow-hidden p-3 text-xl leading-(--bento-compact-line-height) page-wide:leading-(--bento-wide-line-height)"
      style={style}
    >
      <p
        className={cn(
          "w-full min-w-0 wrap-break-word whitespace-pre-wrap",
          isEditing
            ? "bento-item-drag-handle cursor-grab active:cursor-grabbing"
            : undefined,
        )}
      >
        {item.data.text}
      </p>
      {item.data.url !== undefined && !isEditing ? (
        <a
          href={item.data.url}
          target="_blank"
          rel="noreferrer"
          aria-label="Open text link"
          className="absolute right-3 bottom-3 inline-flex size-7 items-center justify-center rounded-full bg-white/80 text-foreground transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-ring"
        >
          <ArrowUpRight
            aria-hidden="true"
            className="size-4"
          />
        </a>
      ) : null}
    </div>
  );
}
