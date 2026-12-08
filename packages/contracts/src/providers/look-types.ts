import type { BENTO_BLOCK_SIZE_PRESETS } from "@foundly/domain/bento-layout";
import type { Static, TSchema } from "typebox";

export const ICON_NAMES = ["none", "upvote", "like"] as const;
export type IconName = (typeof ICON_NAMES)[number];

export type Preset = (typeof BENTO_BLOCK_SIZE_PRESETS)["link"][number];

export type Slots = { action: boolean; media: boolean };

type ActionLook = Readonly<{
  label: string;
  bg: string;
  text: string;
  outline?: true;
  icon?: IconName;
  labelNoStat?: string;
}>;

export type KeysOf<D, V> = {
  [K in keyof D]-?: [NonNullable<D[K]>] extends [V] ? K : never;
}[keyof D];

type ElementOf<A> = NonNullable<A> extends readonly (infer E)[] ? E : never;

export type ImagesLook<D> = Readonly<
  | {
      field: KeysOf<D, readonly string[]>;
      pick?: never;
      isGrid?: boolean;
    }
  | {
      [F in KeysOf<D, readonly object[]>]: {
        field: F;
        pick: KeysOf<ElementOf<D[F]>, string>;
        isGrid?: boolean;
      };
    }[KeysOf<D, readonly object[]>]
>;

export type Look<D> = Readonly<{
  card?: string;
  action?: ActionLook;
  stat?: Readonly<{ field: KeysOf<D, number> }>;
  images?: ImagesLook<D>;
  graph?: KeysOf<D, string>;
  locked?: true;
  presets?: Partial<Record<Preset, Partial<Slots>>>;
}>;

export type ProviderLook<D> = Look<D> &
  Readonly<{ targets?: Readonly<Record<string, Look<D>>> }>;

export type AnyProviderLook = Readonly<{
  card?: string;
  action?: ActionLook;
  stat?: Readonly<{ field: string }>;
  images?: Readonly<{
    field: string;
    pick?: string;
    isGrid?: boolean;
  }>;
  graph?: string;
  locked?: true;
  presets?: Partial<Record<Preset, Partial<Slots>>>;
  targets?: Readonly<Record<string, Omit<AnyProviderLook, "targets">>>;
}>;

export const defineLook = <S extends TSchema>(
  schema: S,
  look: ProviderLook<Static<S>>,
): ProviderLook<Static<S>> => {
  void schema;
  return look;
};
