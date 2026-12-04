import type { Handle } from "@grabbin/domain/page";
import { isBentoMediaContentType } from "@grabbin/domain/bento-media";
import { toast } from "@grabbin/ui/components/toast";
import { useEffect, useRef, useState } from "react";
import type { BentoCommand } from "../commands";
import { startBentoMediaUpload } from "../api";
import {
  createLinkDataCommand,
  type BentoLinkItem,
} from "../items/link/commands";
import { getScrapperMetadata } from "../scrapper-metadata";

type UseBentoLinkPreviewImageOptions = Readonly<{
  handle: Handle | undefined;
  item: BentoLinkItem;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>;

const isValidImageFile = (file: File): boolean =>
  isBentoMediaContentType(file.type) && file.type.startsWith("image/");

const notifyInvalidImageFile = (): void => {
  toast.add({
    title: "Choose a valid image file",
    description: "Use a GIF, JPG, or PNG file.",
    type: "error",
  });
};

const notifyImageUploadFailure = (cause: unknown): void => {
  toast.add({
    title: "Preview image upload failed",
    description: cause instanceof Error ? cause.message : "Please try again.",
    type: "error",
  });
};

export const useUploadLinkPreviewImage = ({
  handle,
  item,
  onCommand,
}: UseBentoLinkPreviewImageOptions) => {
  const itemRef = useRef(item);
  const operationIdRef = useRef<string | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>();
  const previewUrlsRef = useRef(new Set<string>());

  useEffect(() => {
    itemRef.current = item;
  }, [item]);

  useEffect(
    () => () => {
      operationIdRef.current = undefined;
      for (const localPreviewUrl of previewUrlsRef.current)
        URL.revokeObjectURL(localPreviewUrl);
      previewUrlsRef.current.clear();
    },
    [],
  );

  const onCancelUpload = () => {
    operationIdRef.current = undefined;
    setIsUploading(false);
    setPreviewUrl(undefined);
  };

  const onSelectFile = async (file: File): Promise<void> => {
    if (handle === undefined || onCommand === undefined) return;

    if (!isValidImageFile(file)) {
      notifyInvalidImageFile();
      return;
    }

    const selectedItem = itemRef.current;
    const selectedMetadata = getScrapperMetadata(selectedItem.data.metadata);
    if (selectedMetadata === undefined) return;

    const operationId = crypto.randomUUID();
    const originalUrl = selectedItem.data.url;
    const originalImageUrl = selectedMetadata.image_url;
    operationIdRef.current = operationId;
    setIsUploading(true);
    let localPreviewUrl: string | undefined;

    try {
      localPreviewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(localPreviewUrl);
      setPreviewUrl(localPreviewUrl);

      const upload = await startBentoMediaUpload(
        handle,
        file,
        crypto.randomUUID(),
      );
      await upload.completion;

      if (operationIdRef.current !== operationId) return;
      const currentItem = itemRef.current;
      const currentMetadata = getScrapperMetadata(currentItem.data.metadata);
      if (
        currentMetadata === undefined ||
        currentItem.data.url !== originalUrl ||
        currentMetadata.image_url !== originalImageUrl
      ) {
        setPreviewUrl(undefined);
        return;
      }

      onCommand(
        createLinkDataCommand(currentItem, {
          ...currentItem.data,
          metadata: { ...currentMetadata, image_url: upload.objectKey },
        }),
      );
      setPreviewUrl(undefined);
    } catch (cause: unknown) {
      if (operationIdRef.current !== operationId) return;
      setPreviewUrl(undefined);
      notifyImageUploadFailure(cause);
    } finally {
      if (operationIdRef.current === operationId) {
        operationIdRef.current = undefined;
        setIsUploading(false);
      }
    }
  };

  return { isUploading, onCancelUpload, onSelectFile, previewUrl };
};
