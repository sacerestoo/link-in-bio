import type {
  ProviderTokenStorage,
  ProviderTokenTransaction,
  ProviderTokenValues,
} from "@grabbin/provider-tokens/types";
import { and, eq, sql, type InferSelectModel } from "drizzle-orm";
import type { Database } from "../client";
import { providerTokens } from "../schema/provider-tokens";

type DatabaseTransaction = Parameters<
  Parameters<Database["transaction"]>[0]
>[0];

export type ProviderTokenRecord = InferSelectModel<typeof providerTokens>;

export const createProviderTokenStorage = (
  database: Database,
): ProviderTokenStorage => ({
  withLock: <T>(
    provider: string,
    onLocked: (tokenTransaction: ProviderTokenTransaction) => Promise<T>,
  ): Promise<T> =>
    database.transaction(async (transaction) => {
      await transaction.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${provider}, 0))`,
      );

      const tokenTransaction: ProviderTokenTransaction = {
        find: () => findProviderToken(transaction, provider),
        save: (values) => saveProviderToken(transaction, values),
        deleteIfCurrent: (tokenFingerprint) =>
          deleteProviderTokenIfCurrent(transaction, provider, tokenFingerprint),
        markReauthenticationRequiredIfCurrent: (tokenFingerprint) =>
          markProviderTokenIfCurrent(transaction, provider, tokenFingerprint),
      };
      return onLocked(tokenTransaction);
    }),
});

const findProviderToken = async (
  transaction: DatabaseTransaction,
  provider: string,
): Promise<ProviderTokenRecord | undefined> => {
  const [record] = await transaction
    .select()
    .from(providerTokens)
    .where(eq(providerTokens.provider, provider))
    .limit(1)
    .for("update");
  return record;
};

const saveProviderToken = async (
  transaction: DatabaseTransaction,
  values: ProviderTokenValues,
): Promise<void> => {
  await transaction
    .insert(providerTokens)
    .values(values)
    .onConflictDoUpdate({
      target: providerTokens.provider,
      set: {
        tokenCiphertext: values.tokenCiphertext,
        initializationVector: values.initializationVector,
        credentialFingerprint: values.credentialFingerprint,
        tokenFingerprint: values.tokenFingerprint,
        expiresAt: values.expiresAt,
        status: values.status,
        lastRefreshedAt: values.lastRefreshedAt,
        updatedAt: new Date(),
      },
    });
};

const deleteProviderTokenIfCurrent = async (
  transaction: DatabaseTransaction,
  provider: string,
  tokenFingerprint: string,
): Promise<void> => {
  await transaction
    .delete(providerTokens)
    .where(
      and(
        eq(providerTokens.provider, provider),
        eq(providerTokens.tokenFingerprint, tokenFingerprint),
      ),
    );
};

const markProviderTokenIfCurrent = async (
  transaction: DatabaseTransaction,
  provider: string,
  tokenFingerprint: string,
): Promise<void> => {
  await transaction
    .update(providerTokens)
    .set({ status: "reauth_required", updatedAt: new Date() })
    .where(
      and(
        eq(providerTokens.provider, provider),
        eq(providerTokens.tokenFingerprint, tokenFingerprint),
      ),
    );
};
