import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoLayoutMode } from "@grabbin/domain/bento-layout";
import type { ImageCrop } from "@grabbin/domain/image-crop";
import type { ReactElement } from "react";
import type { BentoCommand } from "../../commands";
import {
  BentoOptionNumberField,
  getBentoItemValidationError,
} from "../shared/options";

type MediaItem = Extract<BentoItem, { type: "media" }>;
type CropCoordinate = keyof ImageCrop;

export function MediaCropOptions({
  item,
  mode,
  onCommand,
}: Readonly<{
  item: MediaItem;
  mode: BentoLayoutMode;
  onCommand: (command: BentoCommand) => void;
}>): ReactElement {
  const currentCrop: ImageCrop = item.style.crop?.[mode] ?? {
    x: 0,
    y: 0,
    width: 100,
    height: 100,
  };
  const commitCrop = (
    coordinate: CropCoordinate,
    value: number | undefined,
  ) => {
    if (value === undefined) return "Enter a crop value from 0 to 100.";
    const crop = { ...currentCrop, [coordinate]: value };
    const style = {
      ...item.style,
      crop: { ...item.style.crop, [mode]: crop },
    };
    const error = getBentoItemValidationError({ ...item, style });
    if (error !== undefined) return "Keep the crop inside the image bounds.";
    onCommand({ type: "update-style", id: item.id, itemType: "media", style });
    return null;
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">Crop position</legend>
      <div className="grid grid-cols-2 gap-3">
        <BentoOptionNumberField
          id={`${item.id}-crop-x`}
          key={`${item.id}-${mode}-crop-x:${currentCrop.x}`}
          label="Left (%)"
          value={currentCrop.x}
          min={0}
          max={100}
          step={0.1}
          onCommit={(value) => commitCrop("x", value)}
        />
        <BentoOptionNumberField
          id={`${item.id}-crop-y`}
          key={`${item.id}-${mode}-crop-y:${currentCrop.y}`}
          label="Top (%)"
          value={currentCrop.y}
          min={0}
          max={100}
          step={0.1}
          onCommit={(value) => commitCrop("y", value)}
        />
        <BentoOptionNumberField
          id={`${item.id}-crop-width`}
          key={`${item.id}-${mode}-crop-width:${currentCrop.width}`}
          label="Width (%)"
          value={currentCrop.width}
          min={0.1}
          max={100}
          step={0.1}
          onCommit={(value) => commitCrop("width", value)}
        />
        <BentoOptionNumberField
          id={`${item.id}-crop-height`}
          key={`${item.id}-${mode}-crop-height:${currentCrop.height}`}
          label="Height (%)"
          value={currentCrop.height}
          min={0.1}
          max={100}
          step={0.1}
          onCommit={(value) => commitCrop("height", value)}
        />
      </div>
    </fieldset>
  );
}
