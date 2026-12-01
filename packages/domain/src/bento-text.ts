import * as v from "valibot";
import { bentoItemBaseFields, optionalHttpsUrlSchema } from "./bento-item-base";

export const BENTO_TEXT_ALIGNMENTS = ["left", "center", "right"] as const;
export const BENTO_VERTICAL_ALIGNMENTS = ["top", "center", "bottom"] as const;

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
  url: optionalHttpsUrlSchema,
});

export const bentoTextItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("text"),
  data: bentoTextDataSchema,
  style: v.strictObject(bentoTextStyleFields),
});
