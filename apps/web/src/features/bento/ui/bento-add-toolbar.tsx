"use client";

import type { BentoItem } from "@grabbin/domain/bento";
import type { Handle } from "@grabbin/domain/page";
import {
  BENTO_MAP_DEFAULT_LOCATION,
  BENTO_MAP_DEFAULT_ZOOM,
} from "@grabbin/domain/bento-map";
import { BENTO_MEDIA_CONTENT_TYPES } from "@grabbin/domain/bento-media";
import { Button } from "@grabbin/ui/components/button";
import { useRef, type ReactElement } from "react";
import { useBentoMediaAdder } from "../hooks/use-bento-media-adder";
import { reduceBentoItems } from "../reducer";

type BentoAddToolbarProps = Readonly<{
  handle: Handle;
  items: readonly BentoItem[];
  onItemsChange: (items: readonly BentoItem[]) => void;
}>;

export function BentoAddToolbar({
  handle,
  items,
  onItemsChange,
}: BentoAddToolbarProps): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);

  const { onMediaFileChange } = useBentoMediaAdder({
    handle,
    items,
    onItemsChange,
  });
  const onAddItem = (item: BentoItem) => {
    const nextItems = reduceBentoItems(items, { type: "add", item });
    if (nextItems === items) return;

    onItemsChange(nextItems);
  };
  /*
  const onSectionAdd = () => {
    const sectionItem: BentoItem = {
      id: crypto.randomUUID(),
      type: "section",
      layouts: {
        wide: { x: 0, y: 0, preset: "fullBanner" },
        compact: { x: 0, y: 0, preset: "fullBanner" },
      },
      data: { title: "" },
      style: {},
    };
    onAddItem(sectionItem);
  };
  */
  const onMapAdd = () => {
    const mapItem: BentoItem = {
      id: crypto.randomUUID(),
      type: "map",
      layouts: {
        wide: { x: 0, y: 0, preset: "squareSmall" },
        compact: { x: 0, y: 0, preset: "squareSmall" },
      },
      data: {
        ...BENTO_MAP_DEFAULT_LOCATION,
        zoom: BENTO_MAP_DEFAULT_ZOOM,
      },
      style: {},
    };
    onAddItem(mapItem);
  };

  return (
    <div className="flex flex-row items-center gap-2 rounded-2xl p-2 shadow-default">
      <Button variant="ghost">link</Button>
      <Button variant="ghost">text</Button>
      {/*
      <Button
        type="button"
        variant="ghost"
        aria-label="Add section"
        onClick={onSectionAdd}
      >
        section
      </Button>
      */}
      <Button
        type="button"
        variant="ghost"
        aria-label="Add map"
        onClick={onMapAdd}
      >
        map
      </Button>
      <Button
        type="button"
        variant="ghost"
        aria-label="Add media"
        onClick={() => inputRef.current?.click()}
      >
        media
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={BENTO_MEDIA_CONTENT_TYPES.join(",")}
        aria-hidden="true"
        tabIndex={-1}
        className="sr-only"
        onChange={onMediaFileChange}
      />
    </div>
  );
}
