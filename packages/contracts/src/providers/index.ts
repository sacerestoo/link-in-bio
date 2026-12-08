/* eslint-disable import/max-dependencies -- ProviderId must come from one exhaustive provider list. */
import type { Static } from "typebox";
import { appStoreProvider } from "./app-store";
import { appleMusicProvider } from "./apple-music";
import { behanceProvider } from "./behance";
import { buyMeACoffeeProvider } from "./buy-me-a-coffee";
import { chzzkProvider } from "./chzzk";
import { discordProvider } from "./discord";
import { dribbbleProvider } from "./dribbble";
import { facebookProvider } from "./facebook";
import { figmaProvider } from "./figma";
import { genericProvider } from "./generic";
import { ghostProvider } from "./ghost";
import { githubProvider } from "./github";
import { googlePlayProvider } from "./google-play";
import { gumroadProvider } from "./gumroad";
import { hashnodeProvider } from "./hashnode";
import { instagramProvider } from "./instagram";
import { koFiProvider } from "./ko-fi";
import { linkedinProvider } from "./linkedin";
import { mediumProvider } from "./medium";
import { noteProvider } from "./note";
import { patreonProvider } from "./patreon";
import { pinterestProvider } from "./pinterest";
import { productHuntProvider } from "./product-hunt";
import { redditProvider } from "./reddit";
import { rssProvider } from "./rss";
import { soopProvider } from "./soop";
import { soundcloudProvider } from "./soundcloud";
import { spotifyProvider } from "./spotify";
import { substackProvider } from "./substack";
import { threadsProvider } from "./threads";
import { tiktokProvider } from "./tiktok";
import { twitchProvider } from "./twitch";
import { xProvider } from "./x";
import { youtubeProvider } from "./youtube";
import { youtubeMusicProvider } from "./youtube-music";

export const providerDefinitions = [
  appleMusicProvider,
  appStoreProvider,
  behanceProvider,
  buyMeACoffeeProvider,
  chzzkProvider,
  discordProvider,
  dribbbleProvider,
  facebookProvider,
  figmaProvider,
  githubProvider,
  googlePlayProvider,
  gumroadProvider,
  hashnodeProvider,
  ghostProvider,
  instagramProvider,
  koFiProvider,
  linkedinProvider,
  mediumProvider,
  noteProvider,
  patreonProvider,
  pinterestProvider,
  productHuntProvider,
  redditProvider,
  rssProvider,
  soundcloudProvider,
  soopProvider,
  spotifyProvider,
  substackProvider,
  threadsProvider,
  tiktokProvider,
  twitchProvider,
  xProvider,
  youtubeProvider,
  youtubeMusicProvider,
  genericProvider,
] as const;

export { genericProvider };

type RegisteredProviderDefinition = (typeof providerDefinitions)[number];
type ProviderDataSchemaByProvider = {
  [
    Definition in RegisteredProviderDefinition as Definition["targetRules"]["provider"]
  ]: Definition["providerDataSchema"];
};

export type ProviderId =
  RegisteredProviderDefinition["targetRules"]["provider"];
export type ProviderDataByProvider = {
  [Provider in ProviderId]: Static<ProviderDataSchemaByProvider[Provider]>;
};
export type ProviderData = ProviderDataByProvider[ProviderId];

const providerDefinitionsByProviderDataOrder: readonly RegisteredProviderDefinition[] =
  [...providerDefinitions].toSorted((left, right) => {
    const leftProvider = left.targetRules.provider;
    const rightProvider = right.targetRules.provider;
    if (leftProvider === "generic") return rightProvider === "generic" ? 0 : -1;
    if (rightProvider === "generic") return 1;
    const leftName = leftProvider.replaceAll("_", "");
    const rightName = rightProvider.replaceAll("_", "");
    return leftName < rightName ? -1 : leftName > rightName ? 1 : 0;
  });

export const providerDataContracts = providerDefinitionsByProviderDataOrder.map(
  ({ targetRules: { provider }, providerDataSchema }) => ({
    provider,
    schema: providerDataSchema,
  }),
);

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- key set equals ProviderDataSchemaByProvider
export const providerDataSchemas = Object.fromEntries(
  providerDataContracts.map(({ provider, schema }) => [provider, schema]),
) as ProviderDataSchemaByProvider;
