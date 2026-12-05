import {
  getTextBackgroundStyle,
  normalizeHexColor,
  TEXT_BACKGROUND_COLORS,
} from "@foundly/domain/bento-text";
import { Button } from "@foundly/ui/components/button";
import { Input } from "@foundly/ui/components/input";
import { Popover, PopoverContent } from "@foundly/ui/components/popover";
import { cn } from "@foundly/ui/lib/utils";
import { overlay, useOverlayData } from "overlay-kit";
import { useRef, useState, type ReactElement } from "react";

type TextBackgroundPaletteProps = Readonly<{
  backgroundColor: string;
  draftColor: string;
  hasError: boolean;
  onDraftColorChange: (color: string) => void;
  onColorSelect: (color: string) => void;
  onCommit: () => void;
  onCancel: () => void;
}>;

type TextBackgroundTriggerProps = Readonly<{
  backgroundColor: string;
  onColorSelect: (color: string) => void;
}>;

export function TextBackgroundTrigger(
  props: TextBackgroundTriggerProps,
): ReactElement {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [activeOverlayId, setActiveOverlayId] = useState<string | null>(null);
  const overlays = useOverlayData();
  const isOpen =
    activeOverlayId !== null && (overlays[activeOverlayId]?.isOpen ?? false);
  const { backgroundColor } = props;
  const selectedColor = TEXT_BACKGROUND_COLORS.find(
    (option) => option.value === backgroundColor,
  );

  const togglePalette = () => {
    if (isOpen && activeOverlayId !== null) {
      const overlayId = activeOverlayId;
      overlay.close(overlayId);
      window.setTimeout(() => {
        overlay.unmount(overlayId);
      }, 200);
      return;
    }

    const anchor = triggerRef.current;
    if (!anchor) return;

    const overlayId = overlay.open((overlayProps) => (
      <TextBackgroundPaletteOverlay
        isOpen={overlayProps.isOpen}
        onClose={overlayProps.close}
        onUnmount={overlayProps.unmount}
        anchor={anchor}
        backgroundColor={props.backgroundColor}
        onColorSelect={props.onColorSelect}
      />
    ));
    setActiveOverlayId(overlayId);
  };

  return (
    <Button
      ref={triggerRef}
      type="button"
      size="icon"
      variant="ghost"
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-label="Toggle text background color options"
      className="size-8 cursor-pointer! rounded-md text-primary-foreground hover:bg-white/20 hover:text-primary-foreground aria-expanded:bg-primary-foreground"
      onClick={togglePalette}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-5 rounded-full border border-white/20",
          selectedColor?.value === "#ffffff" ? "bg-white" : undefined,
        )}
        style={getTextBackgroundStyle(backgroundColor)}
      />
    </Button>
  );
}

function TextBackgroundPaletteOverlay({
  isOpen,
  onClose,
  onUnmount,
  anchor,
  backgroundColor,
  onColorSelect,
}: Readonly<{
  isOpen: boolean;
  onClose: () => void;
  onUnmount: () => void;
  anchor: HTMLButtonElement;
}> &
  TextBackgroundTriggerProps): ReactElement {
  const [draftColor, setDraftColor] = useState(backgroundColor);
  const [selectedColor, setSelectedColor] = useState(backgroundColor);
  const normalizedDraftColor = normalizeHexColor(draftColor);
  const hasError =
    draftColor.trim().length > 0 && normalizedDraftColor === undefined;

  const commitColor = () => {
    if (
      normalizedDraftColor === undefined ||
      normalizedDraftColor === selectedColor
    ) {
      return;
    }
    setDraftColor(normalizedDraftColor);
    setSelectedColor(normalizedDraftColor);
    onColorSelect(normalizedDraftColor);
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(nextOpen, eventDetails) => {
        if (nextOpen) return;
        const target = eventDetails.event.target;
        if (
          eventDetails.reason === "outside-press" &&
          target instanceof Node &&
          anchor.contains(target)
        ) {
          eventDetails.cancel();
          return;
        }
        onClose();
        window.setTimeout(onUnmount, 200);
      }}
    >
      <PopoverContent
        anchor={anchor}
        align="center"
        side="bottom"
        sideOffset={8}
        positionerClassName="z-[100003]"
        className="grid-action w-[min(18rem,calc(100vw-2rem))] overflow-hidden rounded-lg border-0 bg-foreground p-1 shadow-lg"
      >
        <TextBackgroundPalette
          backgroundColor={selectedColor}
          draftColor={draftColor}
          hasError={hasError}
          onDraftColorChange={setDraftColor}
          onColorSelect={(color) => {
            setDraftColor(color);
            setSelectedColor(color);
            onColorSelect(color);
          }}
          onCommit={commitColor}
          onCancel={() => {
            setDraftColor(selectedColor);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function TextBackgroundPalette({
  backgroundColor,
  draftColor,
  hasError,
  onDraftColorChange,
  onColorSelect,
  onCommit,
  onCancel,
}: TextBackgroundPaletteProps): ReactElement {
  const selectedColor = TEXT_BACKGROUND_COLORS.find(
    (option) => option.value === backgroundColor,
  );

  return (
    <div className="flex flex-col gap-2 border-t border-white/10">
      <div
        role="group"
        aria-label="Text background color options"
        className="grid grid-cols-8 gap-1 p-1 pt-1.5"
      >
        {TEXT_BACKGROUND_COLORS.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-label={option.label}
            aria-pressed={selectedColor?.id === option.id}
            title={option.label}
            className={cn(
              "size-7 shrink-0 cursor-pointer rounded-full border border-white/20 shadow-none transition-[transform,opacity] focus-visible:ring-2 focus-visible:ring-ring/50",
              selectedColor?.id === option.id
                ? "ring-2 ring-white/90"
                : undefined,
            )}
            style={{ backgroundColor: option.value }}
            onClick={() => {
              onColorSelect(option.value);
            }}
          />
        ))}
      </div>
      <Input
        aria-label="Text background hex color"
        aria-invalid={hasError}
        value={draftColor}
        placeholder="#ffffff"
        className="h-8 border-white/10 bg-background/10 px-2 font-mono text-xs text-primary-foreground caret-background! shadow-none hover:bg-background/10! focus-visible:ring-0 focus-visible:hover:bg-background/10"
        onChange={(event) => {
          onDraftColorChange(event.currentTarget.value);
        }}
        onBlur={onCommit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onCommit();
          }
          if (event.key === "Escape") onCancel();
        }}
      />
    </div>
  );
}
