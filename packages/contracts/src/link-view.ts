import { Type, type Static } from "typebox";
import { Value } from "typebox/value";
import type { ScrapperMetadataResponse } from "./metadata";
import { providerDefinitions, type ProviderId } from "./providers/index";
import {
  ICON_NAMES,
  type AnyProviderLook,
  type IconName,
  type Preset,
  type Slots,
} from "./providers/look-types";

export type { AnyProviderLook, IconName, Preset, Slots };
export { ICON_NAMES };

type AnyLook = Omit<AnyProviderLook, "targets">;

export const PRESET_SLOTS = {
  squareSmall: { action: true, media: false },
  halfBanner: { action: true, media: false },
  landscape: { action: true, media: true },
  portrait: { action: true, media: true },
  squareLarge: { action: true, media: true },
} as const satisfies Record<Preset, Slots>;

const githubGraphDaySchema = Type.Object(
  {
    count: Type.Number(),
    level: Type.Number(),
    color: Type.String(),
    weekday: Type.Number(),
  },
  { additionalProperties: false },
);

const githubGraphSchema = Type.Object(
  {
    total_contributions: Type.Number(),
    weeks: Type.Array(
      Type.Object(
        {
          days: Type.Array(githubGraphDaySchema),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);

export type GithubGraph = Static<typeof githubGraphSchema>;

export const parseGithubGraph = (value: unknown): GithubGraph | null => {
  if (typeof value !== "string") return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Value.Check(githubGraphSchema, parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
};

const compactNumberFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatCompactNumber = (value: number): string =>
  compactNumberFormatter.format(value);

type MediaByKind = {
  images: { urls: readonly string[]; isGrid: boolean };
  graph: { graph: GithubGraph };
};
export type MediaKind = keyof MediaByKind;
export type MediaOf<Kind extends MediaKind> = {
  kind: Kind;
} & MediaByKind[Kind];
export type Media = { [Kind in MediaKind]: MediaOf<Kind> }[MediaKind];

export type LinkAction = Readonly<{
  label: string;
  detail?: string;
  bg: string;
  text: string;
  outline?: true;
  icon: IconName;
}>;

export type LinkView = Readonly<{
  card?: string;
  action?: LinkAction;
  media?: Media;
  imageLocked: boolean;
}>;

type ProviderLooks = Readonly<Record<ProviderId, AnyProviderLook>>;

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- key set equals ProviderLooks
export const providerLooks = Object.fromEntries(
  providerDefinitions.map(({ targetRules: { provider }, look }) => [
    provider,
    look,
  ]),
) as ProviderLooks;

type ProviderDataRecord = Readonly<Record<string, unknown>>;

const toHttpsUrl = (value: unknown): string[] =>
  typeof value === "string" && value.startsWith("https://") ? [value] : [];

const readProviderUrls = (
  data: ProviderDataRecord,
  images: AnyLook["images"],
): string[] => {
  const values: unknown = images === undefined ? undefined : data[images.field];
  if (!Array.isArray(values)) return [];
  return values.flatMap((value: unknown) =>
    toHttpsUrl(
      images?.pick === undefined || typeof value !== "object" || value === null
        ? value
        : Reflect.get(value, images.pick),
    ),
  );
};

const GRID_LOCK_MIN_IMAGES = 4;

// A locked look counts as locked only when its provider grid has four https images.
const isLockedGrid = (
  look: AnyLook,
  providerUrls: readonly string[],
): boolean =>
  look.locked === true &&
  look.images?.isGrid === true &&
  providerUrls.length >= GRID_LOCK_MIN_IMAGES;

const readStat = (
  data: ProviderDataRecord,
  stat: AnyLook["stat"],
): number | undefined => {
  const value = stat === undefined ? undefined : data[stat.field];
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
};

const buildAction = (
  action: AnyLook["action"],
  stat: number | undefined,
): LinkAction | undefined => {
  if (action === undefined) return undefined;
  const { label, labelNoStat, icon = "none", ...colors } = action;
  if (stat === undefined)
    return { ...colors, label: labelNoStat ?? label, icon: "none" };
  return { ...colors, label, detail: formatCompactNumber(stat), icon };
};

const buildMedia = (
  look: AnyLook,
  data: ProviderDataRecord,
  userImageUrl: string | null | undefined,
): Media => {
  const graph = parseGithubGraph(
    look.graph === undefined ? undefined : data[look.graph],
  );
  if (graph !== null) return { kind: "graph", graph };

  const providerUrls = readProviderUrls(data, look.images);
  const userUrls =
    userImageUrl === undefined || userImageUrl === null || userImageUrl === ""
      ? []
      : [userImageUrl];
  if (isLockedGrid(look, providerUrls)) {
    return { kind: "images", urls: providerUrls, isGrid: true };
  }
  // Unlocked cards use provider images only when the user set no image.
  // A locked look short of four provider images behaves as unlocked.
  if (
    look.locked !== true &&
    providerUrls.length > 0 &&
    userUrls.length === 0
  ) {
    const isGrid = look.images?.isGrid ?? false;
    return {
      kind: "images",
      urls: isGrid ? providerUrls : providerUrls.slice(0, 1),
      isGrid,
    };
  }
  return { kind: "images", urls: userUrls, isGrid: false };
};

export const getLinkView = (
  metadata: ScrapperMetadataResponse | undefined,
  preset: Preset,
  looks: ProviderLooks = providerLooks,
): LinkView => {
  const providerLook = metadata === undefined ? {} : looks[metadata.provider];
  const targetLook = providerLook.targets?.[metadata?.target_type ?? ""] ?? {};
  const look: AnyLook = { ...providerLook, ...targetLook };
  const slots: Slots = {
    ...PRESET_SLOTS[preset],
    ...providerLook.presets?.[preset],
    ...targetLook.presets?.[preset],
  };
  const data: ProviderDataRecord = Object.fromEntries(
    Object.entries(metadata?.provider_data ?? {}),
  );

  return {
    card: look.card,
    action: slots.action
      ? buildAction(look.action, readStat(data, look.stat))
      : undefined,
    media: slots.media
      ? buildMedia(look, data, metadata?.image_url)
      : undefined,
    imageLocked: isLockedGrid(look, readProviderUrls(data, look.images)),
  };
};
