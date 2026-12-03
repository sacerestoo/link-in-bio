import type { ScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import { parseBentoItem, type BentoItem } from "@grabbin/domain/bento";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import * as v from "valibot";
import { bentoMutations } from "../mutations";
import { reduceBentoItems } from "../reducer";

type UseBentoLinkAdderOptions = Readonly<{
  items: readonly BentoItem[];
  onItemsChange: (items: readonly BentoItem[]) => void;
}>;

type AddBentoLinkItemOptions = Readonly<{
  url: string;
  itemsRef: { current: readonly BentoItem[] };
  fetchMetadata: (url: string) => Promise<ScrapperMetadataResponse>;
  onItemsChange: UseBentoLinkAdderOptions["onItemsChange"];
}>;

const httpsLinkUrlSchema = v.pipe(
  v.string(),
  v.trim(),
  v.maxLength(2048),
  v.url(),
  v.check((value) => value.toLowerCase().startsWith("https://")),
);

const normalizeLinkUrl = (value: string): string => {
  const trimmedValue = value.trim();
  const url = /^https?:\/\//iu.test(trimmedValue)
    ? trimmedValue
    : `https://${trimmedValue}`;
  if (!v.safeParse(httpsLinkUrlSchema, url).success)
    throw new Error("Enter a valid HTTPS URL.");
  return url;
};

const addBentoLinkItem = async ({
  url,
  itemsRef,
  fetchMetadata,
  onItemsChange,
}: AddBentoLinkItemOptions): Promise<void> => {
  const normalizedUrl = normalizeLinkUrl(url);
  const metadata = await fetchMetadata(normalizedUrl);
  const linkItem = parseBentoItem({
    id: crypto.randomUUID(),
    type: "link",
    layouts: {
      wide: { x: 0, y: 0, preset: "squareSmall" },
      compact: { x: 0, y: 0, preset: "squareSmall" },
    },
    data: { url: normalizedUrl, metadata },
    style: {},
  });
  const currentItems = itemsRef.current;
  const nextItems = reduceBentoItems(currentItems, {
    type: "add",
    item: linkItem,
  });
  if (nextItems === currentItems)
    throw new Error("There is no room to add this link.");

  itemsRef.current = nextItems;
  onItemsChange(nextItems);
};

export const useBentoLinkAdder = ({
  items,
  onItemsChange,
}: UseBentoLinkAdderOptions) => {
  const itemsRef = useRef(items);
  const { mutateAsync, isPending } = useMutation(
    bentoMutations.fetchLinkMetadata(),
  );

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const onAddLink = (url: string) =>
    addBentoLinkItem({
      url,
      itemsRef,
      fetchMetadata: mutateAsync,
      onItemsChange,
    });

  return { isPending, onAddLink };
};
