import type { ScrapperMetadataResponse } from "@foundly/contracts/metadata";
import { parseBentoItem, type BentoItem } from "@foundly/domain/bento";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { createLinkDataCommand } from "../items/link/commands";
import { bentoMutations } from "../mutations";
import { reduceBentoItems } from "../reducer";

export type BentoLinkAddHandler = (url: string) => void;

type UseBentoLinkAdderOptions = Readonly<{
  items: readonly BentoItem[];
  onItemsChange: (items: readonly BentoItem[]) => void;
}>;

type AddBentoLinkItemOptions = Readonly<{
  url: string;
  itemsRef: { current: readonly BentoItem[] };
  onItemsChange: UseBentoLinkAdderOptions["onItemsChange"];
}>;

type ApplyFetchedLinkMetadataOptions = AddBentoLinkItemOptions &
  Readonly<{
    itemId: BentoItem["id"];
    isActiveRef: { current: boolean };
    fetchMetadata: (url: string) => Promise<ScrapperMetadataResponse>;
  }>;

const addBentoLinkItem = ({
  url,
  itemsRef,
  onItemsChange,
}: AddBentoLinkItemOptions): Extract<BentoItem, { type: "link" }> => {
  const linkItem = parseBentoItem({
    id: crypto.randomUUID(),
    type: "link",
    layouts: {
      wide: { x: 0, y: 0, preset: "squareSmall" },
      compact: { x: 0, y: 0, preset: "squareSmall" },
    },
    data: { url },
    style: {},
  });
  if (linkItem.type !== "link") throw new Error("Could not create link item.");
  const currentItems = itemsRef.current;
  const nextItems = reduceBentoItems(currentItems, {
    type: "add",
    item: linkItem,
  });
  if (nextItems === currentItems)
    throw new Error("There is no room to add this link.");

  itemsRef.current = nextItems;
  onItemsChange(nextItems);
  return linkItem;
};

const applyFetchedLinkMetadata = async ({
  itemId,
  url,
  itemsRef,
  isActiveRef,
  fetchMetadata,
  onItemsChange,
}: ApplyFetchedLinkMetadataOptions): Promise<void> => {
  try {
    const metadata = await fetchMetadata(url);
    if (!isActiveRef.current) return;
    const currentItems = itemsRef.current;
    const currentItem = currentItems.find((item) => item.id === itemId);
    if (currentItem?.type !== "link" || currentItem.data.url !== url) return;

    const nextItems = reduceBentoItems(
      currentItems,
      createLinkDataCommand(currentItem, {
        ...currentItem.data,
        metadata: { ...metadata, ...currentItem.data.metadata },
      }),
    );
    itemsRef.current = nextItems;
    onItemsChange(nextItems);
  } catch {
    // Preview extraction is optional; the link has already been added.
  }
};

export const useBentoLinkAdder = ({
  items,
  onItemsChange,
}: UseBentoLinkAdderOptions) => {
  const itemsRef = useRef(items);
  const isActiveRef = useRef(true);
  const { mutateAsync } = useMutation(bentoMutations.fetchLinkMetadata());

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    isActiveRef.current = true;
    return () => {
      isActiveRef.current = false;
    };
  }, []);

  const onLinkAdd: BentoLinkAddHandler = (url) => {
    const linkItem = addBentoLinkItem({
      url,
      itemsRef,
      onItemsChange,
    });
    void applyFetchedLinkMetadata({
      url: linkItem.data.url,
      itemId: linkItem.id,
      itemsRef,
      isActiveRef,
      fetchMetadata: mutateAsync,
      onItemsChange,
    });
  };

  return { onLinkAdd };
};
