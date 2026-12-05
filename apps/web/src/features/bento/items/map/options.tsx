import type { BentoItem } from "@foundly/domain/bento";
import type { ReactElement } from "react";
import { Button } from "@foundly/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@foundly/ui/components/popover";
import Expand from "lucide-react/icons/expand";
import LocateFixed from "lucide-react/icons/locate-fixed";
import Minus from "lucide-react/icons/minus";
import Plus from "lucide-react/icons/plus";
import { useBentoMapInteraction } from "./interaction";

type MapItem = Extract<BentoItem, { type: "map" }>;
type MapControlButtonsProps = Readonly<
  Pick<ReturnType<typeof useBentoMapInteraction>, "onZoom" | "onLocate">
>;

export function MapOptions({
  item,
}: Readonly<{ item: MapItem }>): ReactElement {
  const { isOpen, onOpenChange, onZoom, onLocate } = useBentoMapInteraction();

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open, details) => {
        const target = details.event.target;
        const targetItem =
          target instanceof Element
            ? target.closest("[data-bento-item-id]")
            : null;
        const targetItemId =
          targetItem instanceof HTMLElement
            ? targetItem.dataset.bentoItemId
            : undefined;
        if (
          !open &&
          details.reason === "outside-press" &&
          targetItemId === item.id
        ) {
          details.cancel();
          return;
        }
        onOpenChange(open);
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={isOpen ? "Close map controls" : "Open map controls"}
            aria-pressed={isOpen}
            aria-expanded={isOpen}
            title={isOpen ? "Close map controls" : "Open map controls"}
            className="size-8 cursor-pointer! rounded-md text-primary-foreground hover:bg-white/20 hover:text-primary-foreground aria-expanded:bg-primary-foreground aria-expanded:text-primary"
          />
        }
      >
        <Expand
          aria-hidden="true"
          className="size-4 stroke-[2.5px]"
        />
      </PopoverTrigger>
      <PopoverContent
        align="center"
        side="bottom"
        sideOffset={8}
        finalFocus={false}
        positionerClassName="z-[100003]"
        data-bento-item-drag-cancel="true"
        className="grid-action flex w-auto flex-row items-center gap-0.5 rounded-lg border-0 bg-foreground/95 p-1 text-white shadow-large"
      >
        <PopoverTitle className="sr-only">Map controls</PopoverTitle>
        <MapControlButtons
          onLocate={onLocate}
          onZoom={onZoom}
        />
      </PopoverContent>
    </Popover>
  );
}

function MapControlButtons({
  onLocate,
  onZoom,
}: MapControlButtonsProps): ReactElement {
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Zoom out"
        title="Zoom out"
        onClick={() => {
          onZoom("out");
        }}
        className="size-8 shrink-0 cursor-pointer! rounded-md text-white hover:bg-white/20 hover:text-white focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <Minus
          aria-hidden="true"
          className="size-4 stroke-[2.5px]"
        />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Zoom in"
        title="Zoom in"
        onClick={() => {
          onZoom("in");
        }}
        className="size-8 shrink-0 cursor-pointer! rounded-md text-white hover:bg-white/20 hover:text-white focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <Plus
          aria-hidden="true"
          className="size-4 stroke-[2.5px]"
        />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Use current location"
        title="Use current location"
        onClick={onLocate}
        className="size-8 shrink-0 cursor-pointer! rounded-md text-white hover:bg-white/20 hover:text-white focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <LocateFixed
          aria-hidden="true"
          className="size-4 stroke-[2.5px]"
        />
      </Button>
    </>
  );
}
