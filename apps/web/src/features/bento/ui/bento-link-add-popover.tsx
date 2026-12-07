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
import { toast } from "@foundly/ui/components/toast";
import { useState, type ReactElement, type SubmitEvent } from "react";

type BentoLinkAddPopoverProps = Readonly<{
  onLinkAdd: (url: string) => void | Promise<void>;
}>;

export function BentoLinkAddPopover({
  onLinkAdd,
}: BentoLinkAddPopoverProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [url, setUrl] = useState("");

  const onSubmitLink = async (value: string) => {
    try {
      await onLinkAdd(value);
      setUrl("");
      setIsOpen(false);
    } catch (cause: unknown) {
      toast.add({
        title: "Could not add link",
        description:
          cause instanceof Error ? cause.message : "Please try again.",
        type: "error",
      });
    }
  };
  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSubmitLink(url);
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size={"icon"}
            aria-label="Add link"
          >
            <Link className="size-5" />
          </Button>
        }
      />
      <PopoverContent
        align="start"
        side="top"
        sideOffset={12}
        className="w-80 p-0"
      >
        <PopoverHeader hidden>
          <PopoverTitle className={"sr-only"}>Add link</PopoverTitle>
        </PopoverHeader>
        <form onSubmit={onSubmit}>
          <InputGroup
            size={"2xl"}
            className="shadow-none has-[[data-slot=input-group-control]:focus-visible]:ring-0"
          >
            <InputGroupInput
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              autoFocus
              inputMode="url"
              aria-label="Link URL"
              placeholder="Add link..."
              value={url}
              onChange={(event) => {
                setUrl(event.currentTarget.value);
              }}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="submit"
                variant={"outline"}
                size={"sm"}
                className={
                  "rounded-sm px-3 py-4 text-primary hover:text-primary!"
                }
                disabled={url.trim().length === 0}
              >
                Add
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
      </PopoverContent>
    </Popover>
  );
}
