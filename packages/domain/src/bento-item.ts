import * as v from "valibot";
import { bentoLinkItemSchema } from "./bento-link";
import { bentoMapItemSchema } from "./bento-map";
import {
  bentoMediaItemResponseSchema,
  bentoMediaItemSchema,
} from "./bento-media";
import { bentoSectionItemSchema } from "./bento-section";
import { bentoTextItemResponseSchema, bentoTextItemSchema } from "./bento-text";

export const bentoItemSchema = v.variant("type", [
  bentoTextItemSchema,
  bentoMediaItemSchema,
  bentoMapItemSchema,
  bentoSectionItemSchema,
  bentoLinkItemSchema,
]);

// Older stored items may have links that the write schema now rejects.
export const bentoItemResponseSchema = v.variant("type", [
  bentoTextItemResponseSchema,
  bentoMediaItemResponseSchema,
  bentoMapItemSchema,
  bentoSectionItemSchema,
  bentoLinkItemSchema,
]);
