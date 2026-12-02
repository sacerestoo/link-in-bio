import type { BentoItem } from "@grabbin/domain/bento";
import { Button } from "@grabbin/ui/components/button";
import { Field } from "@grabbin/ui/components/field";
import { Input } from "@grabbin/ui/components/input";
import { Link } from "@grabbin/ui/components/link";
import { LinkBroken } from "@grabbin/ui/components/link-broken";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@grabbin/ui/components/popover";
import { Fragment, useRef, useState, type ReactElement } from "react";
import type { BentoCommand } from "../../commands";

type MediaItem = Extract<BentoItem, { type: "media" }>;

type MediaOptionsProps = Readonly<{
  item: MediaItem;
  onCommand: (command: BentoCommand) => void;
}>;

type MediaLinkPopoverProps = Readonly<{
  item: MediaItem;
  onCommand: (command: BentoCommand) => void;
}>;

function MediaLinkPopover({
  item,
  onCommand,
}: MediaLinkPopoverProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [url, setUrl] = useState(item.data.url ?? "");
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <Popover
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <div className="flex items-center gap-1">
        <PopoverTrigger
          render={
            <Button
              ref={triggerRef}
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 cursor-pointer! rounded-md text-primary-foreground hover:bg-white/20 hover:text-primary-foreground aria-expanded:bg-primary-foreground"
            />
          }
        >
          {item.data.url === undefined ? (
            <LinkBroken
              aria-hidden="true"
              className="size-4 stroke-[2.5]"
            />
          ) : (
            <Link
              aria-hidden="true"
              className="size-4 stroke-[2.5]"
            />
          )}
        </PopoverTrigger>
        <PopoverContent
          align="center"
          sideOffset={8}
          className="w-[min(14rem,calc(100vw-2rem))] bg-foreground/95 p-0 text-background caret-background!"
        >
          <PopoverTitle className="sr-only">Media link</PopoverTitle>
          <Field className="gap-1.5">
            <Input
              type="text"
              inputMode="url"
              maxLength={2048}
              size={"xl"}
              value={url}
              autoComplete="off"
              placeholder="https://example.com"
              className="text-sm! caret-background! shadow-none not-focus-visible:hover:bg-transparent focus-visible:ring-0"
              onChange={(event) => {
                setUrl(event.currentTarget.value);
              }}
              onBlur={(event) => {
                const data = {
                  ...item.data,
                  url: url.trim() || undefined,
                };
                onCommand({
                  type: "update-data",
                  id: item.id,
                  itemType: "media",
                  data,
                });
                if (event.relatedTarget !== triggerRef.current) {
                  setIsOpen(false);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
            />
          </Field>
        </PopoverContent>
      </div>
    </Popover>
  );
}

export function MediaOptions({
  item,
  onCommand,
}: MediaOptionsProps): ReactElement {
  return (
    <Fragment>
      <MediaLinkPopover
        item={item}
        onCommand={onCommand}
      />
    </Fragment>
  );
}
