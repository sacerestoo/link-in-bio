import { Button } from "@foundly/ui/components/button";
import { Field } from "@foundly/ui/components/field";
import { Input } from "@foundly/ui/components/input";
import { Link } from "@foundly/ui/components/link";
import { LinkBroken } from "@foundly/ui/components/link-broken";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
} from "@foundly/ui/components/popover";
import { overlay, useOverlayData } from "overlay-kit";
import {
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
} from "react";
import { BentoDemoContext } from "../../demo-context";
import { normalizeBentoLinkUrl } from "../../link-url";

type BentoLinkControlProps = Readonly<{
  label: string;
  value: string;
  onKeyboardDismiss?: () => void;
  onCommit: (value: string | undefined) => string | undefined | null;
}>;

export function BentoLinkControl({
  label,
  value,
  onKeyboardDismiss,
  onCommit,
}: BentoLinkControlProps): ReactElement | null {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [activeOverlayId, setActiveOverlayId] = useState<string | null>(null);
  const overlays = useOverlayData();
  if (useContext(BentoDemoContext)) return null;
  const isOpen =
    activeOverlayId !== null && (overlays[activeOverlayId]?.isOpen ?? false);

  const togglePopover = () => {
    if (isOpen && activeOverlayId !== null) {
      overlay.close(activeOverlayId);
      window.setTimeout(() => {
        overlay.unmount(activeOverlayId);
      }, 200);
      return;
    }

    const anchor = triggerRef.current;
    if (!anchor) return;

    const overlayId = overlay.open((props) => (
      <BentoLinkPopover
        isOpen={props.isOpen}
        onClose={props.close}
        onUnmount={props.unmount}
        anchor={anchor}
        label={label}
        value={value}
        onCommit={onCommit}
        onKeyboardDismiss={onKeyboardDismiss}
      />
    ));
    setActiveOverlayId(overlayId);
  };

  return (
    <div className="flex items-center gap-1">
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        size="icon"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`${value ? "Edit" : "Add"} ${label.toLowerCase()} link`}
        className="size-8 cursor-pointer! rounded-md text-primary-foreground hover:bg-white/20 hover:text-primary-foreground aria-expanded:bg-primary-foreground"
        onClick={togglePopover}
      >
        {value === "" ? (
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
      </Button>
    </div>
  );
}

function BentoLinkPopover({
  isOpen,
  onClose,
  onUnmount,
  anchor,
  label,
  value,
  onKeyboardDismiss,
  onCommit,
}: Readonly<{
  isOpen: boolean;
  onClose: () => void;
  onUnmount: () => void;
  anchor: HTMLButtonElement;
  label: string;
  value: string;
  onKeyboardDismiss?: () => void;
  onCommit: BentoLinkControlProps["onCommit"];
}>): ReactElement {
  const invalidRef = useRef(false);

  const closePopover = () => {
    onClose();
    window.setTimeout(onUnmount, 200);
  };
  const finalFocus: ComponentProps<typeof PopoverContent>["finalFocus"] =
    onKeyboardDismiss === undefined
      ? false
      : (closeType) => {
          if (closeType === "keyboard") onKeyboardDismiss();
          return false;
        };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(nextOpen, eventDetails) => {
        const target = eventDetails.event.target;
        if (
          !nextOpen &&
          eventDetails.reason === "outside-press" &&
          target instanceof Node &&
          anchor.contains(target)
        ) {
          eventDetails.cancel();
          return;
        }
        if (!nextOpen && !invalidRef.current) closePopover();
      }}
    >
      <PopoverContent
        {...{ finalFocus }}
        anchor={anchor}
        align="center"
        sideOffset={8}
        className="w-[min(14rem,calc(100vw-2rem))] bg-foreground/95 p-0 text-background caret-background!"
      >
        <PopoverTitle className="sr-only">{label} link</PopoverTitle>
        <BentoLinkInput
          label={label}
          value={value}
          onCommit={onCommit}
          onClose={closePopover}
          onInvalidChange={(invalid) => {
            invalidRef.current = invalid;
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function BentoLinkInput({
  label,
  value,
  onCommit,
  onClose,
  onInvalidChange,
}: Readonly<{
  label: string;
  value: string;
  onCommit: BentoLinkControlProps["onCommit"];
  onClose: () => void;
  onInvalidChange: (invalid: boolean) => void;
}>): ReactElement {
  const [url, setUrl] = useState(value);
  const [hasError, setHasError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const invalidRef = useRef(false);

  const commitUrl = (valueToCommit: string) => {
    const normalizedUrl = normalizeBentoLinkUrl(valueToCommit);
    const nextUrl =
      normalizedUrl === undefined && valueToCommit.trim() !== ""
        ? null
        : onCommit(normalizedUrl);
    if (nextUrl === null) {
      invalidRef.current = true;
      onInvalidChange(true);
      setHasError(true);
      requestAnimationFrame(() => {
        const input = inputRef.current;
        if (!input) return;
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      });
      return;
    }

    invalidRef.current = false;
    onInvalidChange(false);
    setHasError(false);
    setUrl(nextUrl ?? "");
  };

  return (
    <Field className="gap-1.5">
      <Input
        ref={inputRef}
        type="text"
        inputMode="url"
        maxLength={2048}
        size="xl"
        value={url}
        autoComplete="off"
        placeholder="https://example.com"
        aria-label={`${label} URL`}
        aria-invalid={hasError}
        className="text-sm! caret-background! shadow-none not-focus-visible:hover:bg-transparent focus-visible:ring-0"
        onChange={(event) => {
          setUrl(event.currentTarget.value);
          invalidRef.current = false;
          onInvalidChange(false);
          setHasError(false);
        }}
        onBlur={(event) => {
          commitUrl(event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          event.currentTarget.blur();
          if (!invalidRef.current) onClose();
        }}
      />
    </Field>
  );
}
