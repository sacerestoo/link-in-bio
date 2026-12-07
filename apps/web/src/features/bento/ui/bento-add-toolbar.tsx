"use client";

import type { BentoItem } from "@foundly/domain/bento";
import type { Handle } from "@foundly/domain/page";
import {
  BENTO_MAP_DEFAULT_LOCATION,
  BENTO_MAP_DEFAULT_ZOOM,
} from "@foundly/domain/bento-map";
import { BENTO_MEDIA_CONTENT_TYPES } from "@foundly/domain/bento-media";
import { Button } from "@foundly/ui/components/button";
import CircleFadingArrowUp from "lucide-react/icons/circle-fading-arrow-up";
import Globe from "lucide-react/icons/globe";
import StickyNote from "lucide-react/icons/sticky-note";
import { useRef, type ReactElement } from "react";
import {
  useBentoLinkAdder,
  type BentoLinkAddHandler,
} from "../hooks/use-bento-link-adder";
import { useBentoMediaAdder } from "../hooks/use-bento-media-adder";
import { reduceBentoItems } from "../reducer";
import { BentoLinkAddPopover } from "./bento-link-add-popover";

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
  const { onLinkAdd } = useBentoLinkAdder({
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
  const onTextAdd = () => {
    const textItem: BentoItem = {
      id: crypto.randomUUID(),
      type: "text",
      layouts: {
        wide: { x: 0, y: 0, preset: "squareSmall" },
        compact: { x: 0, y: 0, preset: "squareSmall" },
      },
      data: { text: "" },
      style: {},
    };
    onAddItem(textItem);
  };
  const onMediaAdd = () => {
    inputRef.current?.click();
  };

  return (
    <div className="flex flex-row items-center gap-2 rounded-t-2xl bg-foreground p-2 text-primary-foreground!">
      <BentoAddToolbarActions
        onLinkAdd={onLinkAdd}
        onTextAdd={onTextAdd}
        onMapAdd={onMapAdd}
        onMediaAdd={onMediaAdd}
      />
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

function BentoAddToolbarActions({
  onLinkAdd,
  onTextAdd,
  onMapAdd,
  onMediaAdd,
}: Readonly<{
  onLinkAdd: BentoLinkAddHandler;
  onTextAdd: () => void;
  onMapAdd: () => void;
  onMediaAdd: () => void;
}>): ReactElement {
  return (
    <div className="[&_button:] flex items-center gap-2 [&_button]:text-primary-foreground [&_button:hover]:bg-white/20 [&_button:hover]:text-primary-foreground">
      <BentoLinkAddPopover onLinkAdd={onLinkAdd} />
      <Button
        type="button"
        variant="ghost"
        size={"icon"}
        aria-label="Add text item"
        onClick={onTextAdd}
      >
        <StickyNote className="size-5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size={"icon"}
        aria-label="Add map"
        onClick={onMapAdd}
      >
        <Globe className="size-5 rotate-z-45" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size={"icon"}
        aria-label="Add media"
        onClick={onMediaAdd}
      >
        <CircleFadingArrowUp className="size-5" />
      </Button>
    </div>
  );
}
