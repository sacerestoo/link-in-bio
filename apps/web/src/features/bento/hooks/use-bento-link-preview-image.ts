import type { Handle } from "@grabbin/domain/page";
import { isScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import { isBentoMediaContentType } from "@grabbin/domain/bento-media";
import { toast } from "@grabbin/ui/components/toast";
import { useEffect, useRef, useState } from "react";
import type { BentoCommand } from "../commands";
import { startBentoMediaUpload } from "../api";
import {
  createLinkDataCommand,
  type BentoLinkItem,
} from "../items/link/commands";

type UseBentoLinkPreviewImageOptions = Readonly<{
  handle: Handle;
  item: BentoLinkItem;
  onCommand: (command: BentoCommand) => void;
}>;

export const useBentoLinkPreviewImage = ({
  handle,
  item,
  onCommand,
}: UseBentoLinkPreviewImageOptions) => {
  const itemRef = useRef(item);
  const operationIdRef = useRef<string | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    itemRef.current = item;
  }, [item]);

  useEffect(
    () => () => {
      operationIdRef.current = undefined;
    },
    [],
  );

  const onCancelUpload = () => {
    operationIdRef.current = undefined;
    setIsUploading(false);
  };

  const onSelectFile = async (file: File): Promise<void> => {
    if (
      !isBentoMediaContentType(file.type) ||
      !file.type.startsWith("image/")
    ) {
      toast.add({
        title: "Choose a valid image file",
        description: "Use a GIF, JPG, or PNG file.",
        type: "error",
      });
      return;
    }

    const selectedItem = itemRef.current;
    const selectedMetadata = isScrapperMetadataResponse(
      selectedItem.data.metadata,
    )
      ? selectedItem.data.metadata
      : undefined;
    if (selectedMetadata === undefined) return;

    const operationId = crypto.randomUUID();
    const originalUrl = selectedItem.data.url;
    const originalImageUrl = selectedMetadata.image_url;
    operationIdRef.current = operationId;
    setIsUploading(true);

    try {
      const upload = await startBentoMediaUpload(
        handle,
        file,
        crypto.randomUUID(),
      );
      await upload.completion;

      if (operationIdRef.current !== operationId) return;
      const currentItem = itemRef.current;
      const currentMetadata = isScrapperMetadataResponse(
        currentItem.data.metadata,
      )
        ? currentItem.data.metadata
        : undefined;
      if (
        currentMetadata === undefined ||
        currentItem.data.url !== originalUrl ||
        currentMetadata.image_url !== originalImageUrl
      )
        return;

      onCommand(
        createLinkDataCommand(currentItem, {
          ...currentItem.data,
          metadata: { ...currentMetadata, image_url: upload.objectKey },
        }),
      );
    } catch (cause: unknown) {
      if (operationIdRef.current !== operationId) return;
      toast.add({
        title: "Preview image upload failed",
        description:
          cause instanceof Error ? cause.message : "Please try again.",
        type: "error",
      });
    } finally {
      if (operationIdRef.current === operationId) {
        operationIdRef.current = undefined;
        setIsUploading(false);
      }
    }
  };

  return { isUploading, onCancelUpload, onSelectFile };
};
