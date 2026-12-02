import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement, ReactNode } from "react";
import {
  BENTO_SIZE_PRESET_ICON_RECTS,
  BENTO_SIZE_PRESET_LABELS,
  getAllowedSizePresets,
  type BentoSizePreset,
} from "@grabbin/domain/bento-layout";
import { Button } from "@grabbin/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@grabbin/ui/components/popover";
import { Trash } from "@grabbin/ui/components/trash";
import Settings2 from "lucide-react/icons/settings-2";
import type { BentoCommand } from "../commands";

type BentoItemEditorFrameProps = Readonly<{
  item: BentoItem;
  currentPreset: BentoSizePreset;
  isOptionsOpen: boolean;
  children: ReactNode;
  options: ReactNode | null;
  onOptionsOpenChange: (isOpen: boolean) => void;
  onCommand: (command: BentoCommand) => void;
  onApplyPreset: (preset: BentoSizePreset) => void;
}>;

function BentoPresetIcon({
  preset,
}: Readonly<{ preset: BentoSizePreset }>): ReactElement {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      <rect
        {...BENTO_SIZE_PRESET_ICON_RECTS[preset]}
        stroke="currentColor"
        strokeWidth="2.5"
      />
    </svg>
  );
}

function BentoItemPresetControls({
  item,
  currentPreset,
  options,
  isOptionsOpen,
  onOptionsOpenChange,
  onApplyPreset,
}: Pick<
  BentoItemEditorFrameProps,
  | "item"
  | "currentPreset"
  | "options"
  | "isOptionsOpen"
  | "onOptionsOpenChange"
  | "onApplyPreset"
>): ReactElement | null {
  const presets = getAllowedSizePresets(item.type);
  if (presets.length <= 1 && options === null) return null;

  return (
    <div
      data-bento-item-controls="true"
      className="pointer-events-none absolute top-full left-1/2 z-30 mt-2 flex h-10 w-max -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-1 rounded-lg bg-foreground/95 p-1 opacity-0 shadow-large backdrop-blur-sm transition-opacity duration-150 group-focus-within/image:pointer-events-auto group-focus-within/image:opacity-100 group-hover/image:pointer-events-auto group-hover/image:opacity-100 motion-reduce:transition-none"
    >
      {presets.length > 1
        ? presets.map((preset) => (
            <Button
              key={preset}
              type="button"
              size="icon"
              variant="ghost"
              aria-label={BENTO_SIZE_PRESET_LABELS[preset]}
              aria-pressed={currentPreset === preset}
              title={BENTO_SIZE_PRESET_LABELS[preset]}
              className="size-8 cursor-pointer! rounded-md text-primary-foreground hover:bg-white/20 hover:text-primary-foreground aria-pressed:bg-primary-foreground aria-pressed:text-primary"
              onClick={() => {
                onApplyPreset(preset);
              }}
            >
              <BentoPresetIcon preset={preset} />
            </Button>
          ))
        : null}
      {options === null ? null : (
        <Popover
          open={isOptionsOpen}
          onOpenChange={onOptionsOpenChange}
        >
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Edit options"
                title="Edit options"
                className="size-8 rounded-md text-primary-foreground hover:bg-white/20 hover:text-primary-foreground"
              />
            }
          >
            <Settings2 aria-hidden="true" />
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
    </div>
  );
}

export function BentoItemEditorFrame({
  item,
  currentPreset,
  isOptionsOpen,
  children,
  options,
  onOptionsOpenChange,
  onCommand,
  onApplyPreset,
}: BentoItemEditorFrameProps): ReactElement {
  return (
    <div
      role="group"
      aria-label={`${item.type} item`}
      data-bento-item-type={item.type}
      data-bento-item-options-open={isOptionsOpen ? "true" : undefined}
      className="group/image relative h-full min-h-0 min-w-0 rounded-xl"
    >
      {children}
      <BentoItemPresetControls
        item={item}
        currentPreset={currentPreset}
        options={options}
        isOptionsOpen={isOptionsOpen}
        onOptionsOpenChange={onOptionsOpenChange}
        onApplyPreset={onApplyPreset}
      />
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        aria-label="Delete item"
        title="Delete item"
        data-bento-item-delete-control="true"
        className="pointer-events-none absolute -top-4 -right-4 z-30 inline-flex size-9 items-center justify-center rounded-full opacity-0 shadow-large transition-[opacity,transform,scale,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/image:pointer-events-auto group-hover/image:scale-100 group-hover/image:opacity-100 hover:bg-secondary! focus-visible:pointer-events-auto focus-visible:scale-100 focus-visible:opacity-100 xl:size-10"
        onClick={() => {
          onCommand({ type: "delete", id: item.id });
        }}
      >
        <Trash
          aria-hidden="true"
          className="size-5"
        />
      </Button>
    </div>
  );
}
