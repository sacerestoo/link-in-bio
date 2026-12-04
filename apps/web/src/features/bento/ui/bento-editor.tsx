"use client";

import type { BentoItem } from "@grabbin/domain/bento";
import type { Handle } from "@grabbin/domain/page";
import {
  BENTO_GRID_CONFIG_BY_MODE,
  getBentoGridWidth,
  type BentoLayoutMode,
  type BentoSizePreset,
} from "@grabbin/domain/bento-layout";
import {
  useCallback,
  useEffect,
  useRef,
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
import { BentoMapEditorFrame } from "../items/map/editor-frame";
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
  handle: Handle;
  items: readonly BentoItem[];
  mode: BentoLayoutMode;
  onItemsChange: (items: readonly BentoItem[]) => void;
}>;

type BentoEditorItemProps = Readonly<{
  item: BentoItem;
  currentPreset: BentoSizePreset;
  children: ReactNode;
  onCommand: (command: BentoCommand) => void;
  onApplyPreset: (preset: BentoSizePreset) => void;
}>;

function handleBentoCommand(
  items: readonly BentoItem[],
  command: BentoCommand,
  onItemsChange: BentoEditorProps["onItemsChange"],
): void {
  const nextItems = reduceBentoItems(items, command);
  if (nextItems !== items) onItemsChange(nextItems);
}

function applyBentoGridDrop(
  items: readonly BentoItem[],
  mode: BentoLayoutMode,
  layout: Parameters<typeof compactGridLayout>[0],
  onCommand: (command: BentoCommand) => void,
): void {
  const positions = mapGridLayoutToBentoLayout(
    items,
    mode,
    compactGridLayout(layout, mode),
  );
  if (positions === undefined) return;

  onCommand({ type: "replace-layout", mode, layout: positions });
}

function BentoEditorItem({
  item,
  currentPreset,
  children,
  onCommand,
  onApplyPreset,
}: BentoEditorItemProps): ReactElement {
  const options = getBentoItemOptions({ item, onCommand });

  return (
    <div className="h-full min-w-0">
      {item.type === "map" ? (
        <BentoMapEditorFrame
          item={item}
          currentPreset={currentPreset}
          onCommand={onCommand}
          onApplyPreset={onApplyPreset}
          options={options}
        >
          {children}
        </BentoMapEditorFrame>
      ) : (
        <BentoItemEditorFrame
          item={item}
          currentPreset={currentPreset}
          onCommand={onCommand}
          onApplyPreset={onApplyPreset}
          options={options}
        >
          {children}
        </BentoItemEditorFrame>
      )}
    </div>
  );
}

function getPlaceholderRadius(
  items: readonly BentoItem[],
  draggingItemId: string | undefined,
  mode: BentoLayoutMode,
): number {
  const item = items.find((entry) => entry.id === draggingItemId);
  return item ? getBentoItemRadius(item, item.layouts[mode].preset) : 24;
}

type BentoEditorGridProps = Readonly<{
  items: readonly BentoItem[];
  handle: Handle;
  mode: BentoLayoutMode;
  onCommand: (command: BentoCommand) => void;
}>;

function BentoEditorGrid({
  items,
  handle,
  mode,
  onCommand,
}: BentoEditorGridProps): ReactElement {
  const [draggingItemId, setDraggingItemId] = useState<string>();
  const { width, containerRef, mounted } = useContainerWidth({
    measureBeforeMount: true,
  });
  const layout = mapBentoItemsToGridLayout(items, mode);
  const placeholderRadius = getPlaceholderRadius(items, draggingItemId, mode);
  const { onDragStart, onDrag, onDragStop } = useBentoDragPointer();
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
              cancel: "[data-bento-item-drag-cancel='true']",
              threshold: 0,
              allowMobileScroll: true,
            }}
            resizeConfig={{ enabled: false, handles: [] }}
            compactor={noCompactor}
            onDragStart={(...args) => {
              onDragStart(...args);
              setDraggingItemId(args[1]?.i);
            }}
            onDrag={onDrag}
            onDragStop={(...args) => {
              onDragStop(...args);
              setDraggingItemId(undefined);
              applyBentoGridDrop(items, mode, args[0], onCommand);
            }}
          >
            {items.map((item) => (
              <div key={item.id}>
                <BentoEditorItem
                  item={item}
                  currentPreset={item.layouts[mode].preset}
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
                  <BentoItemViewFrame
                    item={item}
                    isEditing
                  >
                    <BentoItemContent
                      item={item}
                      handle={handle}
                      mode={mode}
                      isEditing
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

export function BentoEditor({
  handle,
  items,
  mode,
  onItemsChange,
}: BentoEditorProps): ReactElement {
  const commandContextRef = useRef({ items, onItemsChange });
  useEffect(() => {
    commandContextRef.current = { items, onItemsChange };
  }, [items, onItemsChange]);
  const onCommand = useCallback((command: BentoCommand) => {
    const currentContext = commandContextRef.current;
    handleBentoCommand(
      currentContext.items,
      command,
      currentContext.onItemsChange,
    );
  }, []);

  return (
    <BentoEditorGrid
      handle={handle}
      items={items}
      mode={mode}
      onCommand={onCommand}
    />
  );
}
