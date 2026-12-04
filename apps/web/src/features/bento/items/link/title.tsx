import type { ScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import { PermissionGate } from "@grabbin/ui/components/permission-gate";
import { Textarea } from "@grabbin/ui/components/textarea";
import { cn } from "@grabbin/ui/lib/utils";
import { useState, type ReactElement } from "react";
import type { BentoCommand } from "../../commands";
import type { LinkCardPreset, LinkItem } from "./types";
import { createLinkDataCommand } from "./commands";

type LinkTitleProps = Readonly<{
  item: LinkItem;
  metadata: ScrapperMetadataResponse | undefined;
  isEditing: boolean;
  preset: LinkCardPreset;
  onCommand?: (command: BentoCommand) => void;
}>;

type LinkTitleDraft = Readonly<{ source: string; value: string }>;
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
  portrait: { content: "h-full leading-4.5" },
  squareLarge: { content: "h-full leading-4.5" },
};

function getLinkTitle(
  metadata: ScrapperMetadataResponse | undefined,
  url: string,
): string {
  const title = metadata?.title?.trim();
  return title === undefined || title.length === 0 ? url : title;
}

export function LinkTitle({
  item,
  metadata,
  isEditing,
  preset,
  onCommand,
}: LinkTitleProps): ReactElement {
  const title = getLinkTitle(metadata, item.data.url);
  const [draft, setDraft] = useState<LinkTitleDraft>(() => ({
    source: title,
    value: title,
  }));
  const value = draft.source === title ? draft.value : title;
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

  if (metadata === undefined || onCommand === undefined) return titleText;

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
            "cursor-text! resize-none border-0 bg-transparent shadow-none hover:bg-secondary! focus-visible:bg-secondary focus-visible:ring-0",
            titleClassName,
            layout.editor,
          )}
          onChange={(event) => {
            setDraft({ source: title, value: event.currentTarget.value });
          }}
          onBlur={() => {
            const nextTitle = value.trim();
            if (nextTitle === "" || nextTitle === title) return;
            onCommand(
              createLinkDataCommand(item, {
                ...item.data,
                metadata: { ...metadata, title: nextTitle },
              }),
            );
          }}
        />
      }
      whenDenied={titleText}
    />
  );
}
