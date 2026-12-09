import { PermissionGate } from "@foundly/ui/components/permission-gate";
import { Textarea } from "@foundly/ui/components/textarea";
import { cn } from "@foundly/ui/lib/utils";
import { useState, type ReactElement } from "react";
import type { BentoCommand } from "../../commands";
import type { LinkCardPreset, LinkItem } from "./types";
import { createLinkDataCommand } from "./commands";

type LinkTitleProps = Readonly<{
  item: LinkItem;
  isEditing: boolean;
  preset: LinkCardPreset;
  onCommand?: (command: BentoCommand) => void;
}>;

type LinkTitleLayout = Readonly<{
  content: string;
  display: string;
  editor: string;
  wrap: "off" | "soft";
}>;

const DEFAULT_LINK_TITLE_LAYOUT: LinkTitleLayout = {
  content: "h-full leading-5",
  display:
    "no-scrollbar overflow-y-auto overscroll-y-contain whitespace-pre-line",
  editor: "overflow-x-hidden overflow-y-auto overscroll-y-contain",
  wrap: "soft",
};

const LINK_TITLE_LAYOUTS: Partial<
  Record<LinkCardPreset, Partial<LinkTitleLayout>>
> = {
  halfBanner: {
    content: "h-8 max-h-8 overflow-hidden leading-8 whitespace-nowrap",
    display: "truncate",
    editor: "overflow-hidden",
    wrap: "off",
  },
  portrait: { content: "h-full leading-[18.5px]" },
  squareLarge: { content: "h-full leading-[18.5px]" },
};

function getLinkTitle(item: LinkItem): string {
  const title = item.data.metadata?.title;
  return typeof title !== "string" || title.trim() === ""
    ? item.data.url
    : title.trim();
}

export function LinkTitle({
  item,
  isEditing,
  preset,
  onCommand,
}: LinkTitleProps): ReactElement {
  const title = getLinkTitle(item);
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? title;
  const layout = {
    ...DEFAULT_LINK_TITLE_LAYOUT,
    ...LINK_TITLE_LAYOUTS[preset],
  };
  const titleClassName = cn(
    "block min-h-0 w-full min-w-0 rounded-sm px-1 py-0 text-sm font-normal text-foreground",
    layout.content,
  );
  const titleText = (
    <p className={cn("wrap-break-word", titleClassName, layout.display)}>
      {title}
    </p>
  );

  if (onCommand === undefined) return titleText;

  return (
    <PermissionGate
      allowed={isEditing}
      whenAllowed={
        <Textarea
          aria-label="Link title"
          data-bento-item-drag-cancel="true"
          rows={1}
          value={value}
          wrap={layout.wrap}
          className={cn(
            "cursor-text! resize-none border-0 bg-transparent shadow-none hover:bg-[color-mix(in_srgb,var(--link-card-bg,var(--background))_96%,black)]! focus-visible:bg-[color-mix(in_srgb,var(--link-card-bg,var(--background))_96%,black)] focus-visible:ring-0",
            titleClassName,
            layout.editor,
          )}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
          }}
          onBlur={() => {
            const nextTitle = value.trim();
            setDraft(null);
            if (nextTitle === "" || nextTitle === title) return;
            onCommand(
              createLinkDataCommand(item, {
                ...item.data,
                metadata: { ...item.data.metadata, title: nextTitle },
              }),
            );
          }}
        />
      }
      whenDenied={titleText}
    />
  );
}
