import type { BentoItem } from "@grabbin/domain/bento";
import type { Handle } from "@grabbin/domain/page";
import {
  isBentoMediaContentType,
  type BentoMediaContentType,
} from "@grabbin/domain/bento-media";
import { toast } from "@grabbin/ui/components/toast";
import { useEffect, useRef, type ChangeEvent } from "react";
import { startBentoMediaUpload } from "../api";
import { reduceBentoItems } from "../reducer";

export type RegisterBentoMediaUpload = (
  objectKey: string,
  completion: Promise<void>,
) => void;

type UseBentoMediaAdderOptions = Readonly<{
  handle: Handle;
  items: readonly BentoItem[];
  onItemsChange: (items: readonly BentoItem[]) => void;
  onRegisterBentoMediaUpload: RegisterBentoMediaUpload;
}>;

type AddMediaItemOptions = Readonly<{
  handle: Handle;
  file: File;
  mimeType: BentoMediaContentType;
  itemsRef: { current: readonly BentoItem[] };
  previewUrlsRef: { current: Map<string, string> };
  onItemsChange: UseBentoMediaAdderOptions["onItemsChange"];
  onRegisterBentoMediaUpload: RegisterBentoMediaUpload;
}>;

const addMediaItem = async ({
  handle,
  file,
  mimeType,
  itemsRef,
  previewUrlsRef,
  onItemsChange,
  onRegisterBentoMediaUpload,
}: AddMediaItemOptions): Promise<void> => {
  const previewUrl = URL.createObjectURL(file);
  const itemId = crypto.randomUUID();
  const mediaItem: BentoItem = {
    id: itemId,
    type: "media",
    layouts: {
      wide: { x: 0, y: 0, preset: "squareSmall" },
      compact: { x: 0, y: 0, preset: "squareSmall" },
    },
    data: { objectKey: previewUrl, mimeType },
    style: { fit: "cover" },
  };
  const latestItems = itemsRef.current;
  const nextItems = reduceBentoItems(latestItems, {
    type: "add",
    item: mediaItem,
  });
  if (nextItems === latestItems) {
    URL.revokeObjectURL(previewUrl);
    throw new Error("The media item could not be added. Try again.");
  }

  previewUrlsRef.current.set(itemId, previewUrl);
  itemsRef.current = nextItems;
  onItemsChange(nextItems);

  try {
    const upload = await startBentoMediaUpload(
      handle,
      file,
      crypto.randomUUID(),
    );
    await upload.completion;

    const currentItems = itemsRef.current;
    const currentItem = currentItems.find((item) => item.id === itemId);
    if (
      currentItem?.type !== "media" ||
      currentItem.data.objectKey !== previewUrl
    ) {
      URL.revokeObjectURL(previewUrl);
      previewUrlsRef.current.delete(itemId);
      return;
    }

    const uploadedItems = reduceBentoItems(currentItems, {
      type: "update-data",
      id: itemId,
      itemType: "media",
      data: { ...currentItem.data, objectKey: upload.objectKey },
    });
    if (uploadedItems === currentItems)
      throw new Error("The media item could not be updated. Try again.");

    onRegisterBentoMediaUpload(upload.objectKey, upload.completion);
    itemsRef.current = uploadedItems;
    onItemsChange(uploadedItems);
  } catch (cause: unknown) {
    const currentItems = itemsRef.current;
    const remainingItems = currentItems.filter((item) => item.id !== itemId);
    if (remainingItems !== currentItems) {
      itemsRef.current = remainingItems;
      onItemsChange(remainingItems);
    }
    URL.revokeObjectURL(previewUrl);
    previewUrlsRef.current.delete(itemId);
    throw cause;
  }
};

export const useBentoMediaAdder = ({
  handle,
  items,
  onItemsChange,
  onRegisterBentoMediaUpload,
}: UseBentoMediaAdderOptions) => {
  const itemsRef = useRef(items);
  const previewUrlsRef = useRef(new Map<string, string>());

  useEffect(() => {
    itemsRef.current = items;
    const itemIds = new Set(items.map((item) => item.id));
    for (const [itemId, previewUrl] of previewUrlsRef.current) {
      if (itemIds.has(itemId)) continue;
      URL.revokeObjectURL(previewUrl);
      previewUrlsRef.current.delete(itemId);
    }
  }, [items]);

  const onMediaFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (file === undefined) return;

    const mimeType = file.type;
    if (!isBentoMediaContentType(mimeType)) {
      toast.add({
        title: "Choose a valid media file",
        description: "Use a GIF, JPG, PNG, MP4, WebM, or MOV file.",
        type: "error",
      });
      return;
    }

    void addMediaItem({
      handle,
      file,
      mimeType,
      itemsRef,
      previewUrlsRef,
      onItemsChange,
      onRegisterBentoMediaUpload,
    }).catch((cause: unknown) => {
      toast.add({
        title: "Media upload failed",
        description:
          cause instanceof Error ? cause.message : "Please try again.",
        type: "error",
      });
    });
  };

  return { onMediaFileChange };
};
