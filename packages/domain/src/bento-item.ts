import * as v from "valibot";
import { bentoCalendlyItemSchema } from "./bento-calendly";
import {
  bentoLinkItemSchema,
  bentoRssItemSchema,
  bentoSpotifyItemSchema,
  bentoTweetItemSchema,
} from "./bento-link";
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
  bentoCalendlyItemSchema,
  bentoRssItemSchema,
  bentoSpotifyItemSchema,
  bentoTweetItemSchema,
]);

export const bentoItemResponseSchema = bentoItemSchema;
