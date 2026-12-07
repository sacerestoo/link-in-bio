import type { Handle } from "@foundly/domain/page";
import type { ReactElement } from "react";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import { cn } from "@foundly/ui/lib/utils";
import type { BentoCommand } from "../../commands";
import type { BentoLinkItem } from "./commands";
import { usePreviewLinkImage } from "../../hooks/use-preview-link-image";
import { useUploadLinkPreviewImage } from "../../hooks/use-upload-link-preview-image";
import { ImageControls } from "./image-controls";

type LinkImageProps = Readonly<{
  item: BentoLinkItem;
  isEditing: boolean;
  handle?: Handle;
  onCommand?: (command: BentoCommand) => void;
  imageClassName: string;
}>;

export function LinkImage({
  item,
  isEditing,
  handle,
  onCommand,
  imageClassName,
}: LinkImageProps): ReactElement {
  const { isUploading, onCancelUpload, onSelectFile, previewUrl } =
    useUploadLinkPreviewImage({ handle, item, onCommand });
  const imageUrl = item.data.metadata?.image_url ?? null;
  const { src, onError } = usePreviewLinkImage(previewUrl ?? imageUrl);

  return (
    <div
      className={cn(
        "group/link-image image-outline relative min-h-0 min-w-0 overflow-hidden rounded-lg bg-black/2.5",
        imageClassName,
      )}
    >
      {src === undefined ? (
        <div
          aria-hidden="true"
          className="size-full bg-inherit"
        />
      ) : (
        <img
          alt=""
          className="size-full rounded-[inherit] object-cover"
          loading="lazy"
          onError={() => {
            onError(src);
          }}
          referrerPolicy="no-referrer"
          src={src}
        />
      )}
      <PermissionGate
        allowed={isEditing && handle !== undefined && onCommand !== undefined}
        whenAllowed={
          <ImageControls
            item={item}
            imageUrl={imageUrl}
            isUploading={isUploading}
            onCancelUpload={onCancelUpload}
            onCommand={onCommand}
            onSelectFile={onSelectFile}
          />
        }
        whenDenied={null}
      />
    </div>
  );
}
