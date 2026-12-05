import type { ScrapperMetadataResponse } from "@foundly/contracts/metadata";
import { BENTO_MEDIA_CONTENT_TYPES } from "@foundly/domain/bento-media";
import { Button } from "@foundly/ui/components/button";
import { Trash } from "@foundly/ui/components/trash";
import ImagePlus from "lucide-react/icons/image-plus";
import { useRef, type ChangeEvent, type ReactElement } from "react";
import type { BentoCommand } from "../../commands";
import { createLinkDataCommand, type BentoLinkItem } from "./commands";

type ImageControlsProps = Readonly<{
  item: BentoLinkItem;
  metadata: ScrapperMetadataResponse | undefined;
  isUploading: boolean;
  onCancelUpload: () => void;
  onCommand: ((command: BentoCommand) => void) | undefined;
  onSelectFile: (file: File) => Promise<void>;
}>;

const IMAGE_ACCEPT = BENTO_MEDIA_CONTENT_TYPES.filter((type) =>
  type.startsWith("image/"),
).join(",");

export function ImageControls({
  item,
  metadata,
  isUploading,
  onCancelUpload,
  onCommand,
  onSelectFile,
}: ImageControlsProps): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);
  const hasImage =
    metadata !== undefined &&
    metadata.image_url !== null &&
    metadata.image_url !== "";

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (file !== undefined) void onSelectFile(file);
  };
  const onRemoveImage = () => {
    if (metadata === undefined || onCommand === undefined) return;

    onCancelUpload();
    onCommand(
      createLinkDataCommand(item, {
        ...item.data,
        metadata: { ...metadata, image_url: null },
      }),
    );
  };

  return (
    <div className="pointer-events-none absolute top-2 left-2 z-20 flex h-9 w-max items-center gap-1 rounded-lg bg-black p-1 opacity-0 shadow-large transition-opacity duration-150 group-focus-within/link-image:pointer-events-auto group-focus-within/link-image:opacity-100 group-hover/link-image:pointer-events-auto group-hover/link-image:opacity-100 motion-reduce:transition-none">
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        aria-hidden="true"
        tabIndex={-1}
        className="sr-only"
        data-bento-item-drag-cancel="true"
        onChange={onFileChange}
      />
      <Button
        type="button"
        size="icon"
        variant="ghost"
        pending={isUploading}
        aria-label={hasImage ? "Replace link image" : "Add link image"}
        title={hasImage ? "Replace link image" : "Add link image"}
        data-bento-item-drag-cancel="true"
        className="size-7 cursor-pointer! rounded-md text-white hover:bg-white/20 hover:text-white"
        onClick={() => inputRef.current?.click()}
      >
        <ImagePlus
          aria-hidden="true"
          className="size-5"
        />
      </Button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label="Remove link image"
        title="Remove link image"
        data-bento-item-drag-cancel="true"
        className="size-7 cursor-pointer! rounded-md text-white hover:bg-white/20 hover:text-white"
        disabled={!hasImage}
        onClick={onRemoveImage}
      >
        <Trash
          aria-hidden="true"
          className="size-5"
        />
      </Button>
    </div>
  );
}
