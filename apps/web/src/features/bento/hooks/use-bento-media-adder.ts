import type { BentoItem } from "@grabbin/domain/bento";
import type { Handle } from "@grabbin/domain/page";
import {
  isBentoMediaContentType,
  type BentoMediaContentType,
} from "@grabbin/domain/bento-media";
import { toast } from "@grabbin/ui/components/toast";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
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

export const useBentoMediaAdder = ({
  handle,
  items,
  onItemsChange,
  onRegisterBentoMediaUpload,
}: UseBentoMediaAdderOptions) => {
  const [isAddingMedia, setIsAddingMedia] = useState(false);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const addMediaItem = async (file: File, mimeType: BentoMediaContentType) => {
    const upload = await startBentoMediaUpload(
      handle,
      file,
      crypto.randomUUID(),
    );
    await upload.completion;
    const mediaItem: BentoItem = {
      id: crypto.randomUUID(),
      type: "media",
      layouts: {
        wide: { x: 0, y: 0, preset: "squareSmall" },
        compact: { x: 0, y: 0, preset: "squareSmall" },
      },
      data: { objectKey: upload.objectKey, mimeType },
      style: { fit: "cover" },
    };
    const latestItems = itemsRef.current;
    const nextItems = reduceBentoItems(latestItems, {
      type: "add",
      item: mediaItem,
    });
    if (nextItems === latestItems)
      throw new Error("The media item could not be added. Try again.");

    onRegisterBentoMediaUpload(upload.objectKey, upload.completion);
    onItemsChange(nextItems);
  };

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

    setIsAddingMedia(true);
    void addMediaItem(file, mimeType)
      .catch((cause: unknown) => {
        toast.add({
          title: "Media upload failed",
          description:
            cause instanceof Error ? cause.message : "Please try again.",
          type: "error",
        });
      })
      .finally(() => {
        setIsAddingMedia(false);
      });
  };

  return { isAddingMedia, onMediaFileChange };
};
