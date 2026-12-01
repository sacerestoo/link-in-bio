import * as v from "valibot";
import { bentoItemBaseFields } from "./bento-item-base";

const bentoSectionDataSchema = v.strictObject({
  title: v.pipe(v.string(), v.trim()),
});

export const bentoSectionItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("section"),
  data: bentoSectionDataSchema,
  style: v.strictObject({}),
});
