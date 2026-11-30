import type { Database } from "@grabbin/db";
import type { ProviderTokenAdapter } from "@grabbin/provider-tokens/types";
import { createProviderTokenStorage } from "@grabbin/db/repositories/provider-token";
import { ProviderTokenManager } from "@grabbin/provider-tokens/manager";
import type { ServerEnv } from "./env";
import { TwitchTokenProvider } from "./twitch-provider-token";

interface ProviderTokenFactory {
  provider: string;
  create: (database: Database, settings: ServerEnv) => ProviderTokenAdapter;
}

const providerTokenFactories: readonly ProviderTokenFactory[] = [
  {
    provider: "twitch",
    create: (database, settings) =>
      new TwitchTokenProvider(createProviderTokenStorage(database), settings),
  },
];

export const createServerProviderTokenManager = (
  provider: string,
  onCreateDatabase: () => Database,
  serverEnv: ServerEnv,
): ProviderTokenManager | undefined => {
  const factory = providerTokenFactories.find(
    (candidate) => candidate.provider === provider,
  );
  if (factory === undefined) return undefined;

  return new ProviderTokenManager([
    factory.create(onCreateDatabase(), serverEnv),
  ]);
};
