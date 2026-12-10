import { parseBentoItem, type BentoItem } from "@foundly/domain/bento";
import {
  HANDLE_UNAVAILABLE_MESSAGE,
  type PageSaveRequest,
} from "@foundly/domain/page";
import {
  and,
  asc,
  eq,
  exists,
  isNull,
  notIlike,
  or,
  type InferSelectModel,
  type SQL,
} from "drizzle-orm";
import type { Database } from "../client";
import { bentoItems } from "../schema/bento-items";
import { customDomains } from "../schema/custom-domains";
import { pages } from "../schema/pages";
import { listBentoItems, saveBentoBatch } from "./bento";

type PageRecord = InferSelectModel<typeof pages>;
type PageProfileInfo = Pick<
  PageRecord,
  "userId" | "handle" | "name" | "bio" | "imageKey" | "imageCrop"
>;
type PageInfo = PageProfileInfo &
  Pick<PageRecord, "updatedAt"> & { bento: BentoItem[] };

export type PageViolation =
  | "not-found"
  | "invalid-handle"
  | "handle-unavailable"
  | "handle-conflict"
  | "invalid-bento-batch"
  | "image-required";

export class PageError extends Error {
  constructor(
    readonly violation: PageViolation,
    message: string,
    readonly reason?: string,
  ) {
    super(message);
    this.name = "PageError";
  }
}

const isPostgresUniqueViolation = (
  error: unknown,
  constraint: string,
): boolean =>
  error instanceof Error &&
  "code" in error &&
  error.code === "23505" &&
  "constraint" in error &&
  error.constraint === constraint;

export const isPageHandleAvailable = async (
  database: Database,
  handle: string,
): Promise<boolean> => {
  const page = await database.query.pages.findFirst({
    columns: { id: true },
    where: (row, { eq: equals }) => equals(row.handle, handle),
  });
  return page === undefined;
};

export const hasPageForUser = async (
  database: Database,
  userId: string,
): Promise<boolean> => {
  const page = await database.query.pages.findFirst({
    columns: { id: true },
    where: (row, { eq: equals }) => equals(row.userId, userId),
  });
  return page !== undefined;
};

export const findOwnedPageId = async (
  database: Database,
  userId: string,
  handle: string,
): Promise<string | undefined> => {
  const page = await database.query.pages.findFirst({
    columns: { id: true },
    where: (row, operators) =>
      and(operators.eq(row.userId, userId), operators.eq(row.handle, handle)),
  });
  return page?.id;
};

export const findPageInfoByUserId = (
  database: Database,
  userId: string,
): Promise<PageProfileInfo | undefined> =>
  database.query.pages.findFirst({
    columns: {
      userId: true,
      handle: true,
      name: true,
      bio: true,
      imageKey: true,
      imageCrop: true,
    },
    where: (page, { eq: equals }) => equals(page.userId, userId),
  });

const findPageInfo = async (
  database: Database,
  condition: SQL,
): Promise<PageInfo | undefined> => {
  const rows = await database
    .select({
      page: {
        userId: pages.userId,
        handle: pages.handle,
        name: pages.name,
        bio: pages.bio,
        imageKey: pages.imageKey,
        imageCrop: pages.imageCrop,
        updatedAt: pages.updatedAt,
      },
      bento: {
        id: bentoItems.id,
        type: bentoItems.type,
        data: bentoItems.data,
        style: bentoItems.style,
        layouts: bentoItems.layouts,
      },
    })
    .from(pages)
    .leftJoin(bentoItems, eq(bentoItems.pageId, pages.id))
    .where(condition);
  const firstRow = rows[0];
  if (firstRow === undefined) return undefined;
  return {
    ...firstRow.page,
    bento: rows.flatMap((row) =>
      row.bento === null ? [] : [parseBentoItem(row.bento)],
    ),
  };
};

export const findPageInfoByHandle = (database: Database, handle: string) =>
  findPageInfo(database, eq(pages.handle, handle));

export const findPageInfoByCustomHostname = (
  database: Database,
  hostname: string,
) =>
  findPageInfo(
    database,
    exists(
      database
        .select({ id: customDomains.id })
        .from(customDomains)
        .where(
          and(
            eq(customDomains.pageId, pages.id),
            eq(customDomains.hostname, hostname),
            eq(customDomains.status, "active"),
          ),
        ),
    ),
  );

export const listSitemapPages = (database: Database) =>
  database
    .select({ handle: pages.handle, updatedAt: pages.updatedAt })
    .from(pages)
    .where(or(isNull(pages.bio), notIlike(pages.bio, "%lorem ipsum%")))
    .orderBy(asc(pages.handle))
    .limit(49_000);

export const findOwnedPageImageKey = async (
  database: Database,
  userId: string,
  handle: string,
): Promise<string | null | undefined> => {
  const page = await database.query.pages.findFirst({
    columns: { imageKey: true },
    where: (row, operators) =>
      and(operators.eq(row.userId, userId), operators.eq(row.handle, handle)),
  });
  return page?.imageKey;
};

export const createPageForUser = async (
  database: Database,
  userId: string,
  handle: string,
): Promise<boolean> => {
  try {
    const [page] = await database
      .insert(pages)
      .values({ id: crypto.randomUUID(), userId, handle })
      .onConflictDoNothing({ target: pages.userId })
      .returning({ id: pages.id });
    return page !== undefined;
  } catch (error) {
    if (isPostgresUniqueViolation(error, "pages_handle_idx"))
      throw new PageError("handle-unavailable", HANDLE_UNAVAILABLE_MESSAGE);
    throw error;
  }
};

export const savePageForUser = async (
  database: Database,
  userId: string,
  handle: string,
  save: PageSaveRequest,
): Promise<PageInfo> => {
  try {
    return await database.transaction(async (transaction) => {
      const [page] = await transaction
        .select({
          id: pages.id,
          userId: pages.userId,
          handle: pages.handle,
          name: pages.name,
          bio: pages.bio,
          imageKey: pages.imageKey,
          imageCrop: pages.imageCrop,
          updatedAt: pages.updatedAt,
        })
        .from(pages)
        .where(and(eq(pages.userId, userId), eq(pages.handle, handle)))
        .limit(1)
        .for("update");

      if (page === undefined)
        throw new PageError("not-found", "Page not found");

      let savedItems: readonly BentoItem[];
      if (save.bento === undefined) {
        savedItems = await listBentoItems(transaction, page.id);
      } else {
        const bentoSave = await saveBentoBatch(
          transaction,
          page.id,
          save.bento,
        );
        if (bentoSave.status === "invalid")
          throw new PageError(
            "invalid-bento-batch",
            `Invalid Bento batch: ${bentoSave.reason}`,
            bentoSave.reason,
          );
        savedItems = bentoSave.items;
      }

      let updatedPage = page;
      if (save.page !== undefined) {
        const [pageAfterUpdate] = await transaction
          .update(pages)
          .set(save.page)
          .where(
            and(
              eq(pages.id, page.id),
              eq(pages.userId, userId),
              eq(pages.handle, handle),
            ),
          )
          .returning({
            id: pages.id,
            userId: pages.userId,
            handle: pages.handle,
            name: pages.name,
            bio: pages.bio,
            imageKey: pages.imageKey,
            imageCrop: pages.imageCrop,
            updatedAt: pages.updatedAt,
          });

        if (pageAfterUpdate === undefined)
          throw new Error("Page disappeared during save.");

        updatedPage = pageAfterUpdate;
      }

      return {
        userId: updatedPage.userId,
        handle: updatedPage.handle,
        name: updatedPage.name,
        bio: updatedPage.bio,
        imageKey: updatedPage.imageKey,
        imageCrop: updatedPage.imageCrop,
        updatedAt: updatedPage.updatedAt,
        bento: [...savedItems],
      };
    });
  } catch (error) {
    if (isPostgresUniqueViolation(error, "pages_handle_idx"))
      throw new PageError("handle-conflict", HANDLE_UNAVAILABLE_MESSAGE);
    throw error;
  }
};
