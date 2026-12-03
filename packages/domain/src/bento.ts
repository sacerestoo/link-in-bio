import * as v from "valibot";
import { bentoItemSchema } from "./bento-item";
import { bentoItemIdSchema } from "./bento-item-base";
import { bentoLayoutSchema } from "./bento-layout";
import { BENTO_MEDIA_OBJECT_KEY_PREFIX } from "./bento-media";

export const parseBentoItem = (value: unknown): BentoItem =>
  v.parse(bentoItemSchema, value);

export const bentoBatchRequestSchema = v.pipe(
  v.strictObject({
    upserts: v.array(bentoItemSchema),
    deletes: v.array(bentoItemIdSchema),
  }),
  v.check(
    (batch) => v.safeParse(bentoLayoutSchema, batch.upserts).success,
    "Upserted items must have valid, non-overlapping layouts.",
  ),
);

export type BentoItem = v.InferOutput<typeof bentoItemSchema>;
export type BentoItemResponse = BentoItem;
export type BentoBatchRequest = v.InferOutput<typeof bentoBatchRequestSchema>;

export const hasBentoItemContent = (item: BentoItem): boolean => {
  switch (item.type) {
    case "text":
      return item.data.text.trim().length > 0;
    case "section":
      return item.data.title.trim().length > 0;
    case "calendly":
    case "link":
    case "map":
    case "media":
    case "rss":
    case "spotify":
    case "tweet":
      return true;
    default: {
      const exhaustiveItem: never = item;
      return exhaustiveItem;
    }
  }
};

export const getBentoMediaObjectKey = (item: BentoItem): string | undefined => {
  if (item.type === "media") return item.data.objectKey;
  if (!("metadata" in item.data)) return undefined;

  const imageUrl = item.data.metadata?.image_url;
  return typeof imageUrl === "string" &&
    imageUrl.startsWith(BENTO_MEDIA_OBJECT_KEY_PREFIX)
    ? imageUrl
    : undefined;
};

export type BentoBatchPolicyError =
  | "duplicate-upsert-id"
  | "duplicate-delete-id"
  | "upsert-delete-overlap"
  | "item-type-change"
  | "invalid-final-layout";

export type BentoBatchPolicyResult =
  | { status: "valid"; items: readonly BentoItem[] }
  | { status: "invalid"; reason: BentoBatchPolicyError };

const hasUniqueItemIds = (ids: readonly BentoItem["id"][]): boolean =>
  new Set(ids).size === ids.length;

export const applyBentoBatchPolicy = (
  persistedItems: readonly BentoItem[],
  batch: BentoBatchRequest,
): BentoBatchPolicyResult => {
  if (!hasUniqueItemIds(batch.upserts.map((item) => item.id)))
    return { status: "invalid", reason: "duplicate-upsert-id" };

  if (!hasUniqueItemIds(batch.deletes))
    return { status: "invalid", reason: "duplicate-delete-id" };

  const deletedItemIds = new Set(batch.deletes);
  if (batch.upserts.some((item) => deletedItemIds.has(item.id)))
    return { status: "invalid", reason: "upsert-delete-overlap" };

  const upsertsWithContent = batch.upserts.filter(hasBentoItemContent);

  const persistedItemById = new Map(
    persistedItems.map((item) => [item.id, item] as const),
  );
  if (
    batch.upserts.some((item) => {
      const persistedItem = persistedItemById.get(item.id);
      return persistedItem !== undefined && persistedItem.type !== item.type;
    })
  )
    return { status: "invalid", reason: "item-type-change" };

  const upsertedItemById = new Map(
    upsertsWithContent.map((item) => [item.id, item] as const),
  );
  const finalItems = [
    ...persistedItems
      .filter((item) => !deletedItemIds.has(item.id))
      .map((item) => upsertedItemById.get(item.id) ?? item),
    ...upsertsWithContent.filter((item) => !persistedItemById.has(item.id)),
  ];
  const finalLayout = v.safeParse(
    bentoLayoutSchema,
    finalItems.map(({ id, type, layouts }) => ({ id, type, layouts })),
  );

  return finalLayout.success
    ? { status: "valid", items: finalItems }
    : { status: "invalid", reason: "invalid-final-layout" };
};

export type BentoViolation = "item-page-conflict";

export class BentoError extends Error {
  constructor(
    readonly violation: BentoViolation,
    message: string,
  ) {
    super(message);
    this.name = "BentoError";
  }
}
