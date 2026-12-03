import type { BentoItem } from "@grabbin/domain/bento";
import { Button } from "@grabbin/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@grabbin/ui/components/popover";
import Ellipsis from "lucide-react/icons/ellipsis";
import { useState, type ReactElement } from "react";
import type { BentoCommand } from "../../commands";
import { BentoLinkControl } from "../shared/link-control";
import { getBentoItemValidationError } from "../shared/options";
import { TextAlignmentOptions } from "./text-alignment-options";
import { TextBackgroundTrigger } from "./text-background-options";

type TextItem = Extract<BentoItem, { type: "text" }>;

export function TextOptions({
  item,
  onCommand,
}: Readonly<{
  item: TextItem;
  onCommand: (command: BentoCommand) => void;
}>): ReactElement {
  const [open, setOpen] = useState(false);
  const backgroundColor = item.style.backgroundColor ?? "#ffffff";

  const updateStyle = (style: TextItem["style"]) => {
    if (getBentoItemValidationError({ ...item, style }) !== undefined) return;
    onCommand({ type: "update-style", id: item.id, itemType: "text", style });
  };
  const commitLink = (url: string | undefined) => {
    const data = { ...item.data, url };
    onCommand({ type: "update-data", id: item.id, itemType: "text", data });
    return url;
  };
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger
        render={
          <Button
            aria-expanded={open}
            aria-label="Open text style options"
            className="size-8 cursor-pointer! rounded-md text-primary-foreground hover:bg-white/20 hover:text-primary-foreground aria-expanded:bg-primary-foreground"
            size="icon"
            type="button"
            variant="ghost"
          />
        }
      >
        <Ellipsis
          className="size-4 stroke-[2.5px]"
          aria-hidden="true"
        />
      </PopoverTrigger>
      <PopoverContent
        align="center"
        side="bottom"
        sideOffset={8}
        finalFocus={false}
        positionerClassName="z-[100003]"
        className="grid-action flex w-auto flex-col gap-2 overflow-hidden rounded-lg border-0 bg-foreground p-1 shadow-lg"
      >
        <div className="flex items-center gap-1">
          <TextAlignmentOptions
            item={item}
            onUpdateStyle={updateStyle}
          />
          <TextBackgroundTrigger
            backgroundColor={backgroundColor}
            onColorSelect={(color) => {
              updateStyle({ ...item.style, backgroundColor: color });
            }}
          />
          <BentoLinkControl
            label="Text"
            value={item.data.url ?? ""}
            onKeyboardDismiss={() => {
              setOpen(false);
            }}
            onCommit={commitLink}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
