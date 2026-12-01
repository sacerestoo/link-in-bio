import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement, ReactNode } from "react";
import {
  getAllowedSizePresets,
  type BentoLayoutMode,
  type BentoSizePreset,
} from "@grabbin/domain/bento-layout";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@grabbin/ui/components/alert-dialog";
import { Button } from "@grabbin/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@grabbin/ui/components/popover";
import GripVertical from "lucide-react/icons/grip-vertical";
import type { BentoCommand } from "../commands";
import { BentoOptionSelect } from "../items/shared/options";
import { getBentoItemRadius } from "./bento-item-view-frame";

const PRESET_LABELS: Record<BentoSizePreset, string> = {
  fullBanner: "Full banner",
  halfBanner: "Half banner",
  squareSmall: "Small square",
  landscape: "Landscape",
  squareLarge: "Large square",
  portrait: "Portrait",
};

type BentoItemEditorFrameProps = Readonly<{
  item: BentoItem;
  mode: BentoLayoutMode;
  isSelected: boolean;
  isOptionsOpen: boolean;
  statusMessage: string;
  children: ReactNode;
  options: ReactNode | null;
  onSelect: () => void;
  onOptionsOpenChange: (isOpen: boolean) => void;
  onCommand: (command: BentoCommand) => void;
}>;

function BentoItemDeleteAction({
  itemId,
  onCommand,
}: Readonly<{
  itemId: string;
  onCommand: (command: BentoCommand) => void;
}>): ReactElement {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="destructive"
            size="sm"
          />
        }
      >
        Delete
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogDescription>
            This item will be removed from your page when the changes are saved.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="danger"
            onClick={() => {
              onCommand({ type: "delete", id: itemId });
            }}
          >
            Delete item
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function BentoItemDragHandle(): ReactElement {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className="bento-item-drag-handle cursor-grab active:cursor-grabbing"
      aria-label="Move item"
      title="Move item"
    >
      <GripVertical aria-hidden="true" />
    </Button>
  );
}

export function BentoItemEditorFrame({
  item,
  mode,
  isSelected,
  isOptionsOpen,
  statusMessage,
  children,
  options,
  onSelect,
  onOptionsOpenChange,
  onCommand,
}: BentoItemEditorFrameProps): ReactElement {
  const presets = getAllowedSizePresets(item.type);
  const currentPreset = item.layouts[mode].preset;

  return (
    <div
      role="group"
      aria-label={`${item.type} item`}
      tabIndex={0}
      className="group relative h-full min-h-0 min-w-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      style={{
        borderRadius: `${getBentoItemRadius(item, item.layouts[mode].preset)}px`,
      }}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      onFocus={onSelect}
    >
      {children}
      {isSelected ? (
        <div className="absolute inset-x-2 top-2 z-20 flex min-w-0 flex-wrap items-start gap-2 rounded-xl bg-popover/95 p-2 text-popover-foreground shadow-large backdrop-blur-sm">
          <BentoItemDragHandle />
          <BentoOptionSelect
            id={`${item.id}-preset`}
            label="Size"
            value={currentPreset}
            options={presets.map((preset) => ({
              value: preset,
              label: PRESET_LABELS[preset],
            }))}
            onValueChange={(preset) => {
              const allowedPreset = presets.find((entry) => entry === preset);
              if (allowedPreset === undefined) return;
              onCommand({
                type: "apply-preset",
                id: item.id,
                mode,
                preset: allowedPreset,
              });
            }}
          />
          {options === null ? null : (
            <Popover
              open={isOptionsOpen}
              onOpenChange={onOptionsOpenChange}
            >
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                  />
                }
              >
                Edit options
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="max-h-[min(70dvh,36rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain"
              >
                <PopoverTitle className="mb-1">Edit {item.type}</PopoverTitle>
                {options}
              </PopoverContent>
            </Popover>
          )}
          <BentoItemDeleteAction
            itemId={item.id}
            onCommand={onCommand}
          />
          {statusMessage === "" ? null : (
            <p className="basis-full text-sm leading-relaxed text-destructive">
              {statusMessage}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
