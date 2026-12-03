import { BENTO_MEDIA_CONTENT_TYPES } from "@grabbin/domain/bento-media";
import { Button } from "@grabbin/ui/components/button";
import { Trash } from "@grabbin/ui/components/trash";
import ImagePlus from "lucide-react/icons/image-plus";
import X from "lucide-react/icons/x";
import { useRef, type ChangeEvent, type ReactElement } from "react";

type LinkPreviewImageControlProps = Readonly<{
  hasImage: boolean;
  isUploading: boolean;
  onCancelUpload: () => void;
  onRemoveImage: () => void;
  onSelectFile: (file: File) => Promise<void>;
}>;

export function LinkPreviewImageControl({
  hasImage,
  isUploading,
  onCancelUpload,
  onRemoveImage,
  onSelectFile,
}: LinkPreviewImageControlProps): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (file !== undefined) void onSelectFile(file);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={BENTO_MEDIA_CONTENT_TYPES.filter((type) =>
          type.startsWith("image/"),
        ).join(",")}
        aria-hidden="true"
        tabIndex={-1}
        className="sr-only"
        data-bento-item-drag-cancel="true"
        onChange={onFileChange}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        pending={isUploading}
        aria-label={hasImage ? "Replace preview image" : "Add preview image"}
        title={hasImage ? "Replace preview image" : "Add preview image"}
        data-bento-item-drag-cancel="true"
        className="size-8 cursor-pointer! rounded-md text-primary-foreground hover:bg-white/20 hover:text-primary-foreground"
        onClick={() => inputRef.current?.click()}
      >
        <ImagePlus aria-hidden="true" />
      </Button>
      {isUploading ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Cancel preview image upload"
          title="Cancel upload"
          data-bento-item-drag-cancel="true"
          className="size-8 cursor-pointer! rounded-md text-primary-foreground hover:bg-white/20 hover:text-primary-foreground"
          onClick={onCancelUpload}
        >
          <X aria-hidden="true" />
        </Button>
      ) : null}
      {hasImage ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Remove preview image"
          title="Remove preview image"
          data-bento-item-drag-cancel="true"
          className="size-8 cursor-pointer! rounded-md text-primary-foreground hover:bg-white/20 hover:text-primary-foreground"
          onClick={onRemoveImage}
        >
          <Trash
            aria-hidden="true"
            className="size-4"
          />
        </Button>
      ) : null}
    </>
  );
}
