import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Preserve the former token table after storage moved to the token-manager
// Durable Object.

export const providerTokensLegacy = pgTable("provider_tokens_legacy", {
  provider: text("provider").primaryKey(),
  tokenCiphertext: text("token_ciphertext"),
  initializationVector: text("initialization_vector"),
  credentialFingerprint: text("credential_fingerprint").notNull(),
  tokenFingerprint: text("token_fingerprint"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  status: text("status").notNull(),
  lastRefreshedAt: timestamp("last_refreshed_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
