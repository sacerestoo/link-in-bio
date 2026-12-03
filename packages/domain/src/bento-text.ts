import * as v from "valibot";
import type { BentoSizePreset } from "./bento-layout";
import { bentoItemBaseFields } from "./bento-item-base";

export const BENTO_TEXT_ALIGNMENTS = ["left", "center", "right"] as const;
export const BENTO_VERTICAL_ALIGNMENTS = ["top", "center", "bottom"] as const;
export const TEXT_BACKGROUND_COLORS = [
  { id: "white", label: "White", value: "#ffffff" },
  { id: "gray", label: "Gray", value: "#d4d4d4" },
  { id: "black", label: "Black", value: "#000000" },
  { id: "red", label: "Red", value: "#ef4444" },
  { id: "orange", label: "Orange", value: "#f97316" },
  { id: "yellow", label: "Yellow", value: "#eab308" },
  { id: "green", label: "Green", value: "#22c55e" },
  { id: "blue", label: "Blue", value: "#3b82f6" },
  { id: "indigo", label: "Indigo", value: "#6366f1" },
  { id: "violet", label: "Violet", value: "#8b5cf6" },
] as const;

export const TEXT_LINE_HEIGHT_BY_PRESET: Record<BentoSizePreset, number> = {
  fullBanner: 32,
  halfBanner: 40,
  squareSmall: 35.5,
  landscape: 35.5,
  squareLarge: 36,
  portrait: 36,
};

type BentoVerticalAlignment = (typeof BENTO_VERTICAL_ALIGNMENTS)[number];

export const getTextForegroundColor = (
  backgroundColor: string | undefined,
): string | undefined => {
  if (backgroundColor === undefined) return undefined;
  if (backgroundColor === "bg-black" || backgroundColor === "bg-foreground")
    return "#fff";
  if (
    backgroundColor === "bg-white" ||
    backgroundColor === "bg-gray-50" ||
    backgroundColor === "bg-neutral-50"
  )
    return "#000";
  if (!backgroundColor.startsWith("#")) return undefined;

  const hex = backgroundColor.slice(1);
  const rgb =
    hex.length === 3 || hex.length === 4
      ? hex
          .slice(0, 3)
          .split("")
          .map((channel) => `${channel}${channel}`)
          .join("")
      : hex.slice(0, 6);
  if (!/^[0-9a-f]{6}$/iu.test(rgb)) return undefined;

  const channels = [0, 2, 4].map((offset) => {
    const channel = Number.parseInt(rgb.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance =
    channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  return luminance > 0.45 ? "#000" : "#fff";
};

export const getDefaultVerticalAlignment = (
  preset: BentoSizePreset,
): BentoVerticalAlignment => (preset === "halfBanner" ? "center" : "top");

export const getVerticalAlignmentClassName = (
  compact: BentoVerticalAlignment,
  wide: BentoVerticalAlignment,
): string =>
  [
    compact === "top" && "justify-start",
    compact === "center" && "justify-center",
    compact === "bottom" && "justify-end",
    wide === "top" && "page-wide:justify-start",
    wide === "center" && "page-wide:justify-center",
    wide === "bottom" && "page-wide:justify-end",
  ]
    .filter(Boolean)
    .join(" ");

export const getTextAreaVerticalAlignmentClassName = (
  compact: BentoVerticalAlignment,
  wide: BentoVerticalAlignment,
): string =>
  [
    compact === "top" && "content-start",
    compact === "center" && "content-center",
    compact === "bottom" && "content-end",
    wide === "top" && "page-wide:content-start",
    wide === "center" && "page-wide:content-center",
    wide === "bottom" && "page-wide:content-end",
  ]
    .filter(Boolean)
    .join(" ");

export const normalizeHexColor = (value: string): string | undefined => {
  const match = value
    .trim()
    .match(/^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/iu);
  const hex = match?.[1]?.toLowerCase();
  if (hex === undefined) return undefined;

  return hex.length === 3 || hex.length === 4
    ? `#${hex
        .split("")
        .map((character) => `${character}${character}`)
        .join("")}`
    : `#${hex}`;
};

const backgroundColorSchema = v.pipe(
  v.string(),
  v.trim(),
  v.check(
    (value) =>
      /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/iu.test(value) ||
      /^bg-(?:transparent|current|inherit|black|white|primary|secondary|background|foreground|muted|accent|destructive|input|ring|brand-[a-z0-9-]+|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950))(?:\/(?:0|5|10|20|25|30|40|50|60|70|75|80|90|95|100))?$/iu.test(
        value,
      ),
    "Use a hex color or background color token.",
  ),
);

const bentoTextStyleFields = {
  textAlign: v.optional(v.picklist(BENTO_TEXT_ALIGNMENTS)),
  verticalAlign: v.optional(v.picklist(BENTO_VERTICAL_ALIGNMENTS)),
  backgroundColor: v.optional(backgroundColorSchema),
};

const bentoTextDataSchema = v.strictObject({
  text: v.pipe(v.string(), v.trim()),
  url: v.optional(v.string()),
});

export const bentoTextItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("text"),
  data: bentoTextDataSchema,
  style: v.strictObject(bentoTextStyleFields),
});

export const getTextBackgroundStyle = (
  backgroundColor: string | undefined,
): Readonly<{ backgroundColor: string }> | undefined => {
  if (backgroundColor === undefined) return undefined;
  if (backgroundColor.startsWith("#")) return { backgroundColor };

  const match = /^bg-([^/]+)(?:\/(\d{1,3}))?$/u.exec(backgroundColor);
  const token = match?.[1];
  if (token === undefined) return undefined;

  const color =
    token === "transparent" ||
    token === "current" ||
    token === "inherit" ||
    token === "black" ||
    token === "white"
      ? token === "current"
        ? "currentColor"
        : token
      : `var(--color-${token})`;
  const opacity = match?.[2];

  return {
    backgroundColor:
      opacity === undefined
        ? color
        : `color-mix(in srgb, ${color} ${opacity}%, transparent)`,
  };
};
