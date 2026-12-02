"use client";

import type { BentoItem } from "@grabbin/domain/bento";
import type { Handle } from "@grabbin/domain/page";
import { BENTO_MEDIA_CONTENT_TYPES } from "@grabbin/domain/bento-media";
import { Button } from "@grabbin/ui/components/button";
import { useRef, type ReactElement } from "react";
import {
  useBentoMediaAdder,
  type RegisterBentoMediaUpload,
} from "../hooks/use-bento-media-adder";

type BentoAddToolbarProps = Readonly<{
  handle: Handle;
  items: readonly BentoItem[];
  onItemsChange: (items: readonly BentoItem[]) => void;
  onRegisterBentoMediaUpload: RegisterBentoMediaUpload;
}>;

export function BentoAddToolbar({
  handle,
  items,
  onItemsChange,
  onRegisterBentoMediaUpload,
}: BentoAddToolbarProps): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);
  const { isAddingMedia, onMediaFileChange } = useBentoMediaAdder({
    handle,
    items,
    onItemsChange,
    onRegisterBentoMediaUpload,
  });

  return (
    <div className="flex flex-row items-center gap-2 rounded-2xl p-2 shadow-default">
      <Button variant="ghost">link</Button>
      <Button variant="ghost">text</Button>
      <Button variant="ghost">section</Button>
      <Button variant="ghost">map</Button>
      <Button
        type="button"
        variant="ghost"
        aria-label="Add media"
        aria-busy={isAddingMedia}
        disabled={isAddingMedia}
        onClick={() => inputRef.current?.click()}
      >
        {isAddingMedia ? "uploading" : "media"}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={BENTO_MEDIA_CONTENT_TYPES.join(",")}
        aria-hidden="true"
        tabIndex={-1}
        className="sr-only"
        disabled={isAddingMedia}
        onChange={onMediaFileChange}
      />
    </div>
  );
}
