import type { BentoItem } from "@foundly/domain/bento";
import type { ReactElement } from "react";
import {
  BENTO_TEXT_ALIGNMENTS,
  BENTO_VERTICAL_ALIGNMENTS,
  getDefaultVerticalAlignment,
} from "@foundly/domain/bento-text";
import { Button } from "@foundly/ui/components/button";
import AlignCenter from "lucide-react/icons/align-center";
import AlignLeft from "lucide-react/icons/align-left";
import AlignRight from "lucide-react/icons/align-right";
import AlignVerticalJustifyCenter from "lucide-react/icons/align-vertical-justify-center";
import AlignVerticalJustifyEnd from "lucide-react/icons/align-vertical-justify-end";
import AlignVerticalJustifyStart from "lucide-react/icons/align-vertical-justify-start";

type TextItem = Extract<BentoItem, { type: "text" }>;

type TextAlignmentOptionsProps = Readonly<{
  item: TextItem;
  onUpdateStyle: (style: TextItem["style"]) => void;
}>;

export function TextAlignmentOptions({
  item,
  onUpdateStyle,
}: TextAlignmentOptionsProps): ReactElement {
  const compactDefaultVerticalAlign = getDefaultVerticalAlignment(
    item.layouts.compact.preset,
  );
  const wideDefaultVerticalAlign = getDefaultVerticalAlignment(
    item.layouts.wide.preset,
  );
  const defaultVerticalAlign =
    compactDefaultVerticalAlign === wideDefaultVerticalAlign
      ? compactDefaultVerticalAlign
      : undefined;
  const verticalAlign = item.style.verticalAlign ?? defaultVerticalAlign;

  return (
    <>
      <fieldset
        className="flex items-center gap-1 border-0 p-0"
        aria-label="Text alignment"
      >
        {BENTO_TEXT_ALIGNMENTS.map((alignment) => {
          const Icon =
            alignment === "left"
              ? AlignLeft
              : alignment === "center"
                ? AlignCenter
                : AlignRight;
          return (
            <Button
              key={alignment}
              type="button"
              size="icon"
              variant="ghost"
              aria-label={"Align text " + alignment}
              aria-pressed={
                item.style.textAlign === alignment ||
                (!item.style.textAlign && alignment === "left")
              }
              className="size-8 rounded-md text-primary-foreground hover:bg-primary-foreground hover:text-primary aria-pressed:bg-primary-foreground aria-pressed:text-primary"
              onClick={() => {
                onUpdateStyle({ ...item.style, textAlign: alignment });
              }}
            >
              <Icon
                className="size-4 stroke-[2.5px]"
                aria-hidden="true"
              />
            </Button>
          );
        })}
      </fieldset>
      <fieldset
        className="flex items-center gap-1 border-0 p-0"
        aria-label="Vertical alignment"
      >
        {BENTO_VERTICAL_ALIGNMENTS.map((alignment) => {
          const Icon =
            alignment === "top"
              ? AlignVerticalJustifyStart
              : alignment === "center"
                ? AlignVerticalJustifyCenter
                : AlignVerticalJustifyEnd;
          return (
            <Button
              key={alignment}
              type="button"
              size="icon"
              variant="ghost"
              aria-label={
                alignment === "top"
                  ? "Align text to the top"
                  : alignment === "center"
                    ? "Align text to the center"
                    : "Align text to the bottom"
              }
              aria-pressed={verticalAlign === alignment}
              className="size-8 rounded-md text-primary-foreground hover:bg-primary-foreground hover:text-primary aria-pressed:bg-primary-foreground aria-pressed:text-primary"
              onClick={() => {
                onUpdateStyle({ ...item.style, verticalAlign: alignment });
              }}
            >
              <Icon
                className="size-4 stroke-[2.5px]"
                aria-hidden="true"
              />
            </Button>
          );
        })}
      </fieldset>
    </>
  );
}
