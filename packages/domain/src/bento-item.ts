import * as v from "valibot";
import { bentoLinkItemSchema } from "./bento-link";
import { bentoMapItemSchema } from "./bento-map";
import { bentoMediaItemSchema } from "./bento-media";
import { bentoSectionItemSchema } from "./bento-section";
import { bentoTextItemSchema } from "./bento-text";

export const bentoItemSchema = v.variant("type", [
  bentoTextItemSchema,
  bentoMediaItemSchema,
  bentoMapItemSchema,
  bentoSectionItemSchema,
  bentoLinkItemSchema,
]);

export const bentoItemResponseSchema = bentoItemSchema;
