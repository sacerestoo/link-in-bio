import { relations, sql } from "drizzle-orm";
import {
  check,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { pages } from "./pages";

export const customDomainStatusEnum = pgEnum("custom_domain_status", [
  "pending",
  "active",
  "disconnecting",
]);

export const customDomains = pgTable(
  "custom_domains",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // Keep the Cloudflare ID available for cleanup even after a page is deleted.
    pageId: text("page_id").references(() => pages.id, {
      onDelete: "set null",
    }),
    hostname: text("hostname").notNull(),
    cloudflareHostnameId: text("cloudflare_hostname_id"),
    status: customDomainStatusEnum("status").default("pending").notNull(),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("custom_domains_page_id_unique").on(table.pageId),
    uniqueIndex("custom_domains_hostname_unique").on(table.hostname),
    uniqueIndex("custom_domains_cloudflare_id_unique").on(
      table.cloudflareHostnameId,
    ),
    check(
      "custom_domains_hostname_canonical",
      sql`char_length(${table.hostname}) between 1 and 253 and ${table.hostname} = lower(${table.hostname}) and right(${table.hostname}, 1) <> '.'`,
    ),
    check(
      "custom_domains_active_has_cloudflare_id",
      sql`${table.status} <> 'active' or ${table.cloudflareHostnameId} is not null`,
    ),
  ],
);

export const customDomainsRelations = relations(customDomains, ({ one }) => ({
  page: one(pages, {
    fields: [customDomains.pageId],
    references: [pages.id],
  }),
}));
