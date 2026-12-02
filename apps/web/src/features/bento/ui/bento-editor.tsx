"use client";

import type { BentoItem } from "@grabbin/domain/bento";
import {
  BENTO_GRID_CONFIG_BY_MODE,
  getBentoGridWidth,
  type BentoLayoutMode,
  type BentoSizePreset,
} from "@grabbin/domain/bento-layout";
import {
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  ReactGridLayout,
  noCompactor,
  useContainerWidth,
} from "react-grid-layout";
import type { BentoCommand } from "../commands";
import { useBentoDragPointer } from "../hooks/use-bento-drag-pointer";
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
import {
  BentoItemViewFrame,
  getBentoItemRadius,
} from "./bento-item-view-frame";

type BentoEditorProps = Readonly<{
  items: readonly BentoItem[];
  mode: BentoLayoutMode;
  onItemsChange: (items: readonly BentoItem[]) => void;
}>;

type BentoEditorItemProps = Readonly<{
  item: BentoItem;
  currentPreset: BentoSizePreset;
  isSelected: boolean;
  isOptionsOpen: boolean;
  children: ReactNode;
  options: ReactNode | null;
  onSelect: () => void;
  onOptionsOpenChange: (isOpen: boolean) => void;
  onCommand: (command: BentoCommand) => void;
  onApplyPreset: (preset: BentoSizePreset) => void;
}>;

function BentoEditorItem({
  item,
  currentPreset,
  isSelected,
  isOptionsOpen,
  children,
  options,
  onSelect,
  onOptionsOpenChange,
  onCommand,
  onApplyPreset,
}: BentoEditorItemProps): ReactElement {
  return (
    <div className="h-full min-w-0">
      <BentoItemEditorFrame
        item={item}
        currentPreset={currentPreset}
        isSelected={isSelected}
        isOptionsOpen={isOptionsOpen}
        onSelect={onSelect}
        onOptionsOpenChange={onOptionsOpenChange}
        onCommand={onCommand}
        onApplyPreset={onApplyPreset}
        options={options}
      >
        {children}
      </BentoItemEditorFrame>
    </div>
  );
}

function getPlaceholderRadius(
  items: readonly BentoItem[],
  selectedItemId: string | undefined,
  mode: BentoLayoutMode,
): number {
  const item = items.find((entry) => entry.id === selectedItemId);
  return item ? getBentoItemRadius(item, item.layouts[mode].preset) : 24;
}

export function BentoEditor({
  items,
  mode,
  onItemsChange,
}: BentoEditorProps): ReactElement | null {
  const [selectedItemId, setSelectedItemId] = useState<string>();
  const [optionsItemId, setOptionsItemId] = useState<string>();
  const { width, containerRef, mounted } = useContainerWidth({
    measureBeforeMount: true,
  });
  const layout = mapBentoItemsToGridLayout(items, mode);
  const placeholderRadius = getPlaceholderRadius(items, selectedItemId, mode);
  const { onDragStart, onDrag, onDragStop } = useBentoDragPointer();
  const onCommand = (command: BentoCommand) => {
    const nextItems = reduceBentoItems(items, command);
    if (nextItems !== items) onItemsChange(nextItems);
  };
  return (
    <BentoGrid className="flex-1">
      <div
        ref={containerRef}
        className="min-w-0"
        style={
          {
            width: getBentoGridWidth(mode),
            "--bento-placeholder-radius": `${placeholderRadius}px`,
          } as CSSProperties
        }
      >
        {mounted ? (
          <ReactGridLayout
            key={mode}
            className="bento-layout is-edit-mode"
            width={width}
            layout={layout}
            gridConfig={BENTO_GRID_CONFIG_BY_MODE[mode]}
            dragConfig={{
              enabled: true,
              handle: ".bento-item-drag-handle",
              threshold: 0,
              allowMobileScroll: true,
            }}
            resizeConfig={{ enabled: false, handles: [] }}
            compactor={noCompactor}
            onDragStart={onDragStart}
            onDrag={onDrag}
            onDragStop={(...args) => {
              onDragStop(...args);
              const positions = mapGridLayoutToBentoLayout(
                items,
                mode,
                compactGridLayout(args[0], mode),
              );
              if (positions === undefined) return;

              onCommand({ type: "replace-layout", mode, layout: positions });
            }}
          >
            {items.map((item) => (
              <div key={item.id}>
                <BentoEditorItem
                  item={item}
                  currentPreset={item.layouts[mode].preset}
                  isSelected={selectedItemId === item.id}
                  isOptionsOpen={optionsItemId === item.id}
                  options={getBentoItemOptions({ item, mode, onCommand })}
                  onSelect={() => {
                    setSelectedItemId(item.id);
                  }}
                  onOptionsOpenChange={(isOpen) => {
                    setOptionsItemId(isOpen ? item.id : undefined);
                  }}
                  onCommand={onCommand}
                  onApplyPreset={(preset) => {
                    onCommand({
                      type: "apply-preset",
                      id: item.id,
                      mode,
                      preset,
                    });
                  }}
                >
                  <BentoItemViewFrame item={item}>
                    <BentoItemContent
                      item={item}
                      mode={mode}
                      isEditing
                      isInteractive={selectedItemId === item.id}
                      onCommand={onCommand}
                    />
                  </BentoItemViewFrame>
                </BentoEditorItem>
              </div>
            ))}
          </ReactGridLayout>
        ) : null}
      </div>
    </BentoGrid>
  );
}
