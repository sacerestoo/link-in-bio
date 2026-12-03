import type { Handle } from "@grabbin/domain/page";
import type { ReactElement } from "react";
import { isScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import type { BentoCommand } from "../../commands";
import { useBentoLinkPreviewImage } from "../../hooks/use-bento-link-preview-image";
import {
  BentoOptionDraftField,
  getBentoItemValidationError,
} from "../shared/options";
import { createLinkDataCommand, type BentoLinkItem } from "./commands";
import { LinkPreviewImageControl } from "./preview-image-control";

type LinkOptionsProps = Readonly<{
  handle: Handle;
  item: BentoLinkItem;
  onCommand: (command: BentoCommand) => void;
}>;

export function LinkOptions({
  handle,
  item,
  onCommand,
}: LinkOptionsProps): ReactElement {
  const { isUploading, onCancelUpload, onSelectFile } =
    useBentoLinkPreviewImage({ handle, item, onCommand });
  const metadata = isScrapperMetadataResponse(item.data.metadata)
    ? item.data.metadata
    : undefined;
  const hasImage =
    metadata !== undefined &&
    metadata.image_url !== null &&
    metadata.image_url !== "";

  const commitUrl = (url: string | undefined) => {
    if (url === undefined) return "Enter a full HTTPS address.";

    const data =
      url === item.data.url && item.data.metadata !== undefined
        ? { url, metadata: item.data.metadata }
        : { url };
    const error = getBentoItemValidationError({ ...item, data });
    if (error !== undefined) return "Use a valid HTTPS URL.";

    if (url !== item.data.url) onCancelUpload();
    onCommand(createLinkDataCommand(item, data));
    return null;
  };

  return (
    <div className="flex items-center gap-1">
      <BentoOptionDraftField
        id={`${item.id}-url`}
        key={`${item.id}-url:${item.data.url}`}
        label="URL"
        type="url"
        value={item.data.url}
        required
        description="Use a full HTTPS address."
        onCommit={commitUrl}
      />
      {metadata === undefined ? null : (
        <LinkPreviewImageControl
          hasImage={hasImage}
          isUploading={isUploading}
          onCancelUpload={onCancelUpload}
          onRemoveImage={() => {
            onCancelUpload();
            onCommand(
              createLinkDataCommand(item, {
                ...item.data,
                metadata: { ...metadata, image_url: null },
              }),
            );
          }}
          onSelectFile={onSelectFile}
        />
      )}
    </div>
  );
}
