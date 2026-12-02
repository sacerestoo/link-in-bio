"use client";

import type { BentoItem } from "@grabbin/domain/bento";
import {
  BENTO_GRID_CONFIG_BY_MODE,
  getBentoGridWidth,
  type BentoLayoutMode,
} from "@grabbin/domain/bento-layout";
import { useState, type ReactElement } from "react";
import {
  ReactGridLayout,
  noCompactor,
  useContainerWidth,
} from "react-grid-layout";
import type { BentoCommand, BentoLayoutPosition } from "../commands";
import {
  mapBentoItemsToGridLayout,
  compactGridLayout,
  mapGridLayoutToBentoLayout,
} from "../layout";
import { reduceBentoItems } from "../reducer";
import { BentoGrid } from "./bento-grid";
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

const getRequestedLayoutChange = (
  items: readonly BentoItem[],
  mode: BentoLayoutMode,
  layout: readonly BentoLayoutPosition[],
): boolean => {
  const positionById = new Map(
    layout.map((position) => [position.id, position] as const),
  );
  return (
    positionById.size !== layout.length ||
    positionById.size !== items.length ||
    items.some((item) => {
      const position = positionById.get(item.id);
      const current = item.layouts[mode];
      return (
        position === undefined ||
        position.x !== current.x ||
        position.y !== current.y ||
        position.preset !== current.preset
      );
    })
  );
};

type BentoEditorItemProps = Readonly<{
  item: BentoItem;
  mode: BentoLayoutMode;
  mapboxAccessToken?: string;
  isSelected: boolean;
  isOptionsOpen: boolean;
  onSelect: () => void;
  onOptionsOpenChange: (isOpen: boolean) => void;
  onCommand: (command: BentoCommand) => void;
  onResolveMediaUrl: (objectKey: string) => string | undefined;
}>;

function BentoEditorItem({
  item,
  mode,
  mapboxAccessToken,
  isSelected,
  isOptionsOpen,
  onSelect,
  onOptionsOpenChange,
  onCommand,
  onResolveMediaUrl,
}: BentoEditorItemProps): ReactElement {
  return (
    <div className="h-full min-w-0">
      <BentoItemEditorFrame
        item={item}
        mode={mode}
        isSelected={isSelected}
        isOptionsOpen={isOptionsOpen}
        onSelect={onSelect}
        onOptionsOpenChange={onOptionsOpenChange}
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
            isInteractive={isSelected}
            mapboxAccessToken={mapboxAccessToken}
            onCommand={onCommand}
            onResolveMediaUrl={onResolveMediaUrl}
          />
        </BentoItemViewFrame>
      </BentoItemEditorFrame>
    </div>
  );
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
  const [gridRevision, setGridRevision] = useState(0);
  const { width, containerRef, mounted } = useContainerWidth({
    measureBeforeMount: true,
  });

  const onCommand = (command: BentoCommand) => {
    const nextItems = reduceBentoItems(items, command);
    if (nextItems === items) {
      if (
        command.type === "replace-layout" &&
        getRequestedLayoutChange(items, command.mode, command.layout)
      )
        setGridRevision((revision) => revision + 1);
      return;
    }

    onItemsChange(nextItems);
  };

  return (
    <BentoGrid>
      <div
        ref={containerRef}
        className="min-w-0"
        style={{ width: getBentoGridWidth(mode) }}
      >
        {mounted ? (
          <ReactGridLayout
            key={`${mode}-${gridRevision}`}
            width={width}
            layout={mapBentoItemsToGridLayout(items, mode)}
            gridConfig={BENTO_GRID_CONFIG_BY_MODE[mode]}
            dragConfig={{
              enabled: true,
              handle: ".bento-item-drag-handle",
              allowMobileScroll: true,
            }}
            resizeConfig={{ enabled: false, handles: [] }}
            compactor={noCompactor}
            onDragStop={(layout) => {
              const positions = mapGridLayoutToBentoLayout(
                items,
                mode,
                compactGridLayout(layout, mode),
              );
              if (positions === undefined) {
                setGridRevision((revision) => revision + 1);
                return;
              }

              onCommand({ type: "replace-layout", mode, layout: positions });
            }}
          >
            {items.map((item) => (
              <div key={item.id}>
                <BentoEditorItem
                  item={item}
                  mode={mode}
                  mapboxAccessToken={mapboxAccessToken}
                  isSelected={selectedItemId === item.id}
                  isOptionsOpen={optionsItemId === item.id}
                  onSelect={() => {
                    setSelectedItemId(item.id);
                  }}
                  onOptionsOpenChange={(isOpen) => {
                    setOptionsItemId(isOpen ? item.id : undefined);
                  }}
                  onCommand={onCommand}
                  onResolveMediaUrl={onResolveMediaUrl}
                />
              </div>
            ))}
          </ReactGridLayout>
        ) : null}
      </div>
    </BentoGrid>
  );
}
