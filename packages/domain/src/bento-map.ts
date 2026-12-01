import * as v from "valibot";
import { bentoItemBaseFields } from "./bento-item-base";

const bentoMapDataSchema = v.strictObject({
  latitude: v.pipe(v.number(), v.minValue(-90), v.maxValue(90)),
  longitude: v.pipe(v.number(), v.minValue(-180), v.maxValue(180)),
  zoom: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(22))),
  caption: v.optional(v.string()),
});

export const bentoMapItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("map"),
  data: bentoMapDataSchema,
  style: v.strictObject({}),
});
