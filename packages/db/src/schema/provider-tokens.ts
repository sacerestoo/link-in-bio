import type { ProviderTokenStatus } from "@grabbin/provider-tokens/types";
import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const providerTokens = pgTable("provider_tokens", {
  provider: text("provider").primaryKey(),
  tokenCiphertext: text("token_ciphertext"),
  initializationVector: text("initialization_vector"),
  credentialFingerprint: text("credential_fingerprint").notNull(),
  tokenFingerprint: text("token_fingerprint"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  status: text("status").$type<ProviderTokenStatus>().notNull(),
  lastRefreshedAt: timestamp("last_refreshed_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
