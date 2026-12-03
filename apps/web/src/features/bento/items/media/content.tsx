import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoLayoutMode } from "@grabbin/domain/bento-layout";
import { Button } from "@grabbin/ui/components/button";
import { Input } from "@grabbin/ui/components/input";
import { LinkBroken } from "@grabbin/ui/components/link-broken";
import { cn } from "@grabbin/ui/lib/utils";
import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import { useState, type ReactElement } from "react";
import type { BentoCommand } from "../../commands";
import { useDisplayedMediaUrl } from "../../hooks/use-displayed-media-url";
import { MediaFrame } from "./media-frame";

type MediaItem = Extract<BentoItem, { type: "media" }>;
type MediaMode = BentoLayoutMode | "responsive";
type MediaContentProps = Readonly<{
  item: MediaItem;
  mode: MediaMode;
  isEditing: boolean;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>;

function MediaUnavailable(): ReactElement {
  return (
    <div className="image-outline surface-line relative flex h-full min-h-20 items-center justify-center overflow-hidden bg-neutral-50 px-4 text-center text-xs text-muted-foreground/50">
      <span className="flex items-center gap-2">
        <LinkBroken
          aria-hidden="true"
          className="size-6 stroke-3"
        />
      </span>
    </div>
  );
}

function MediaCaption({
  item,
  isInteractive,
  hasLinkAction,
  onCommand,
}: Readonly<{
  item: MediaItem;
  isInteractive: boolean;
  hasLinkAction: boolean;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>): ReactElement | null {
  const [caption, setCaption] = useState(item.data.caption ?? "");
  const trimmedCaption = caption.trim();

  if (isInteractive) {
    return (
      <Input
        data-bento-item-drag-cancel="true"
        value={caption}
        placeholder="caption"
        aria-label="Media caption"
        className="pointer-events-auto h-8 w-fit max-w-[calc(100%-2.75rem)] min-w-20 shrink-0 rounded-md bg-background px-2 py-0 text-sm font-medium text-foreground shadow-none outline-1 outline-black/10 outline-solid not-focus-visible:hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:hover:bg-background"
        onChange={(event) => {
          setCaption(event.currentTarget.value);
        }}
        onBlur={() => {
          onCommand?.({
            type: "update-data",
            id: item.id,
            itemType: "media",
            data: { ...item.data, caption: trimmedCaption || undefined },
          });
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
    );
  }

  return trimmedCaption === "" ? null : (
    <p
      data-bento-item-drag-cancel="true"
      className={cn(
        "pointer-events-auto ml-auto flex h-8 w-fit max-w-[calc(100%-2.75rem)] min-w-20 shrink-0 items-center truncate rounded-md bg-background/90 px-2 text-sm font-medium text-foreground",
        hasLinkAction ? "mr-11" : "",
      )}
    >
      {item.data.caption}
    </p>
  );
}

function MediaLinkButton({
  url,
}: Readonly<{ url: string | undefined }>): ReactElement | null {
  if (url === undefined) return null;

  return (
    <Button
      nativeButton={false}
      size={"icon"}
      className={
        "pointer-events-auto absolute right-0 bottom-0 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-item-action text-background transition-colors hover:bg-item-action/90 focus-visible:outline-2 focus-visible:outline-ring"
      }
      render={
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label="Open media link"
          data-bento-item-drag-cancel="true"
        />
      }
    >
      <ArrowUpRight
        aria-hidden="true"
        className="size-4"
      />
    </Button>
  );
}

export function MediaContent({
  item,
  mode,
  isEditing,
  onCommand,
}: MediaContentProps): ReactElement {
  const { src, onError } = useDisplayedMediaUrl(item);
  if (src === undefined || src === "") return <MediaUnavailable />;

  return (
    <MediaFrame
      item={item}
      mode={mode}
      src={src}
      isEditing={isEditing}
      onCommand={onCommand}
      onError={onError}
    >
      <div className="absolute right-4 bottom-4 left-4 z-20 flex items-center justify-between gap-3">
        <MediaCaption
          key={`${item.id}:${item.data.caption ?? ""}`}
          item={item}
          isInteractive={isEditing}
          hasLinkAction={item.data.url !== undefined}
          onCommand={onCommand}
        />
        <MediaLinkButton url={item.data.url} />
      </div>
    </MediaFrame>
  );
}
