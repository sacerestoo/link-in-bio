"use client";

import type { BentoItem } from "@grabbin/domain/bento";
import {
  bentoLayoutSchema,
  type BentoLayoutMode,
} from "@grabbin/domain/bento-layout";
import { useState, type ReactElement } from "react";
import * as v from "valibot";
import type { BentoCommand } from "../commands";
import { reduceBentoItems } from "../reducer";
import { BentoGrid } from "./bento-grid";
import { getBentoGridItemStyle } from "./bento-grid-item-style";
import { BentoItemContent } from "./bento-item-content";
import { BentoItemEditorFrame } from "./bento-item-editor-frame";
import { getBentoItemOptions } from "./bento-item-options";
import { BentoItemViewFrame } from "./bento-item-view-frame";

type BentoEditorProps = Readonly<{
  items: readonly BentoItem[];
  mode: BentoLayoutMode;
  mapboxAccessToken?: string;
  onItemsChange: (items: readonly BentoItem[]) => void;
  onResolveMediaUrl: (objectKey: string) => string | undefined;
}>;

function getLayoutEntries(items: readonly BentoItem[]) {
  return items.map(({ id, type, layouts }) => ({ id, type, layouts }));
}

export function BentoEditor({
  items,
  mode,
  mapboxAccessToken,
  onItemsChange,
  onResolveMediaUrl,
}: BentoEditorProps): ReactElement | null {
  const [selectedItemId, setSelectedItemId] = useState<string>();
  const [optionsItemId, setOptionsItemId] = useState<string>();
  const [layoutMessage, setLayoutMessage] = useState("");

  const onCommand = (command: BentoCommand) => {
    const nextItems = reduceBentoItems(items, command);
    if (nextItems === items) return;

    if (command.type === "apply-preset") {
      const result = v.safeParse(
        bentoLayoutSchema,
        getLayoutEntries(nextItems),
      );
      if (!result.success) {
        setLayoutMessage(
          "Choose a smaller size or remove another item to make room.",
        );
        return;
      }
    }

    setLayoutMessage("");
    onItemsChange(nextItems);
  };

  return (
    <BentoGrid>
      {items.map((item) => (
        <div
          key={item.id}
          className="[grid-column:var(--bento-compact-column)] [grid-row:var(--bento-compact-row)] page-wide:[grid-column:var(--bento-wide-column)] page-wide:[grid-row:var(--bento-wide-row)]"
          style={getBentoGridItemStyle(item)}
        >
          <BentoItemEditorFrame
            item={item}
            mode={mode}
            isSelected={selectedItemId === item.id}
            isOptionsOpen={optionsItemId === item.id}
            statusMessage={selectedItemId === item.id ? layoutMessage : ""}
            onSelect={() => {
              setSelectedItemId(item.id);
            }}
            onOptionsOpenChange={(isOpen) => {
              setOptionsItemId(isOpen ? item.id : undefined);
            }}
            onCommand={onCommand}
            options={getBentoItemOptions({
              item,
              mode,
              onCommand,
              onResolveMediaUrl,
            })}
          >
            <BentoItemViewFrame item={item}>
              <BentoItemContent
                item={item}
                mode={mode}
                isEditing
                isInteractive={selectedItemId === item.id}
                mapboxAccessToken={mapboxAccessToken}
                onCommand={onCommand}
                onResolveMediaUrl={onResolveMediaUrl}
              />
            </BentoItemViewFrame>
          </BentoItemEditorFrame>
        </div>
      ))}
    </BentoGrid>
  );
}
