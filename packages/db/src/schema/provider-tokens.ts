import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Unused since Twitch tokens moved to the token-manager Durable Object.
// The table stays so the schema matches databases that already ran
// 20261130090301_colossal_toro; dropping it needs its own migration.

export const providerTokens = pgTable("provider_tokens", {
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
