"use client";

import type { BentoItem } from "@grabbin/domain/bento";
import { Button } from "@grabbin/ui/components/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@grabbin/ui/components/input-group";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@grabbin/ui/components/popover";
import { toast } from "@grabbin/ui/components/toast";
import { useState, type ReactElement, type SubmitEvent } from "react";
import { useBentoLinkAdder } from "../hooks/use-bento-link-adder";

type BentoLinkAddPopoverProps = Readonly<{
  items: readonly BentoItem[];
  onItemsChange: (items: readonly BentoItem[]) => void;
}>;

export function BentoLinkAddPopover({
  items,
  onItemsChange,
}: BentoLinkAddPopoverProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [url, setUrl] = useState("");
  const { isPending, onAddLink } = useBentoLinkAdder({
    items,
    onItemsChange,
  });

  const onSubmitLink = async (value: string) => {
    try {
      await onAddLink(value);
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
            aria-label="Add link"
          >
            link
          </Button>
        }
      />
      <PopoverContent
        align="start"
        side="top"
        className="w-80"
      >
        <PopoverHeader>
          <PopoverTitle>Add link</PopoverTitle>
        </PopoverHeader>
        <form onSubmit={onSubmit}>
          <InputGroup>
            <InputGroupInput
              autoCapitalize="none"
              autoComplete="url"
              autoCorrect="off"
              autoFocus
              inputMode="url"
              aria-label="Link URL"
              placeholder="https://example.com"
              value={url}
              onChange={(event) => {
                setUrl(event.currentTarget.value);
              }}
              disabled={isPending}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="submit"
                pending={isPending}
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
