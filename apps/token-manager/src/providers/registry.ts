import type { ProviderTokenAdapter } from "./types";
import { twitchTokenProvider } from "./twitch/provider";

const providers: readonly ProviderTokenAdapter[] = [twitchTokenProvider];

export const getProviderTokenAdapter = (
  provider: string,
): ProviderTokenAdapter | undefined =>
  providers.find((adapter) => adapter.provider === provider);
