import type { ScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import type { Handle } from "@grabbin/domain/page";
import type { ReactElement } from "react";
import { PermissionGate } from "@grabbin/ui/components/permission-gate";
import { cn } from "@grabbin/ui/lib/utils";
import type { BentoCommand } from "../../commands";
import type { BentoLinkItem } from "./commands";
import { usePreviewLinkImage } from "../../hooks/use-preview-link-image";
import { useUploadLinkPreviewImage } from "../../hooks/use-upload-link-preview-image";
import { ImageControls } from "./image-controls";

type LinkImageProps = Readonly<{
  item: BentoLinkItem;
  metadata: ScrapperMetadataResponse | undefined;
  isEditing: boolean;
  handle?: Handle;
  onCommand?: (command: BentoCommand) => void;
  imageClassName: string;
}>;

export function LinkImage({
  item,
  metadata,
  isEditing,
  handle,
  onCommand,
  imageClassName,
}: LinkImageProps): ReactElement {
  const { isUploading, onCancelUpload, onSelectFile, previewUrl } =
    useUploadLinkPreviewImage({ handle, item, onCommand });
  const imageUrl = previewUrl ?? metadata?.image_url ?? null;
  const { src, onError } = usePreviewLinkImage(imageUrl);

  return (
    <div
      className={cn(
        "group/link-image image-outline relative min-h-0 min-w-0 overflow-hidden rounded-lg bg-secondary",
        imageClassName,
      )}
    >
      {src === undefined ? (
        <div
          aria-hidden="true"
          className="size-full bg-secondary"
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
        allowed={
          isEditing &&
          metadata !== undefined &&
          handle !== undefined &&
          onCommand !== undefined
        }
        whenAllowed={
          <ImageControls
            item={item}
            metadata={metadata}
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
