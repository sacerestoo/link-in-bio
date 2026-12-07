"use client";

import { Button } from "@foundly/ui/components/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@foundly/ui/components/input-group";
import { Link } from "@foundly/ui/components/link";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@foundly/ui/components/popover";
import {
  useId,
  useState,
  type ClipboardEvent,
  type ChangeEvent,
  type ReactElement,
  type SubmitEvent,
} from "react";
import type { BentoLinkAddHandler } from "../hooks/use-bento-link-adder";
import { INVALID_BENTO_LINK_MESSAGE, normalizeBentoLinkUrl } from "../link-url";

type BentoLinkAddPopoverProps = Readonly<{
  onLinkAdd: BentoLinkAddHandler;
}>;

function useBentoLinkPopover(onLinkAdd: BentoLinkAddHandler) {
  const [isOpen, setIsOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const onOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) setErrorMessage(null);
  };

  const onSubmitLink = (value: string) => {
    setUrl("");
    const normalizedUrl = normalizeBentoLinkUrl(value);
    if (normalizedUrl === undefined) {
      setErrorMessage(INVALID_BENTO_LINK_MESSAGE);
      return;
    }
    try {
      onLinkAdd(normalizedUrl);
      onOpenChange(false);
    } catch (cause: unknown) {
      setErrorMessage(
        cause instanceof Error ? cause.message : "Could not add link.",
      );
    }
  };

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmitLink(url);
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pastedText = event.clipboardData.getData("text/plain");
    if (pastedText.trim() === "") return;
    event.preventDefault();
    onSubmitLink(pastedText);
  };

  const onUrlChange = (event: ChangeEvent<HTMLInputElement>) => {
    setUrl(event.currentTarget.value);
    setErrorMessage(null);
  };

  return {
    isOpen,
    onOpenChange,
    url,
    errorMessage,
    onSubmit,
    onPaste,
    onUrlChange,
  };
}

export function BentoLinkAddPopover({
  onLinkAdd,
}: BentoLinkAddPopoverProps): ReactElement {
  const {
    isOpen,
    onOpenChange,
    url,
    errorMessage,
    onSubmit,
    onPaste,
    onUrlChange,
  } = useBentoLinkPopover(onLinkAdd);
  const errorId = useId();

  return (
    <Popover
      open={isOpen}
      onOpenChange={onOpenChange}
    >
      <BentoLinkAddTrigger />
      <PopoverContent
        align="start"
        side="top"
        sideOffset={12}
        className="w-68 bg-black p-0"
      >
        <PopoverHeader hidden>
          <PopoverTitle className={"sr-only"}>Add link</PopoverTitle>
        </PopoverHeader>
        <form onSubmit={onSubmit}>
          <InputGroup
            size={"2xl"}
            className="shadow-none has-[[data-slot=input-group-control]:focus-visible]:ring-0 has-[[data-slot][aria-invalid=true]]:ring-0"
          >
            <InputGroupInput
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              autoFocus
              inputMode="url"
              aria-label="Link URL"
              placeholder={errorMessage ?? "Add link..."}
              aria-describedby={errorMessage === null ? undefined : errorId}
              aria-invalid={errorMessage !== null}
              className="text-primary-foreground caret-white! aria-invalid:placeholder:text-destructive"
              value={url}
              onPaste={onPaste}
              onChange={onUrlChange}
            />
            <InputGroupAddon
              align="inline-end"
              className="pr-1.5"
            >
              <InputGroupButton
                type="submit"
                variant={"ghost"}
                size={"sm"}
                className={
                  "rounded-md bg-brand-green px-3 py-4 text-primary-foreground hover:bg-brand-green/80 hover:text-primary-foreground"
                }
                disabled={url.trim().length === 0}
              >
                Add
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          <span
            id={errorId}
            className="sr-only"
            role="alert"
          >
            {errorMessage}
          </span>
        </form>
      </PopoverContent>
    </Popover>
  );
}

const BentoLinkAddTrigger = (): ReactElement => (
  <PopoverTrigger
    render={
      <Button
        type="button"
        variant="ghost"
        size={"icon"}
        aria-label="Add link"
        className="aria-expanded:bg-white aria-expanded:text-black aria-expanded:hover:bg-white aria-expanded:hover:text-black"
      >
        <Link className="size-5" />
      </Button>
    }
  />
);
