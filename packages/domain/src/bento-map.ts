import * as v from "valibot";
import { bentoItemBaseFields } from "./bento-item-base";

export const BENTO_MAP_ZOOM_MIN = 0;
export const BENTO_MAP_ZOOM_MAX = 22;
export const BENTO_MAP_DEFAULT_ZOOM = 12;

type BentoMapLocation = Readonly<{
  latitude: number;
  longitude: number;
}>;

export const BENTO_MAP_DEFAULT_LOCATION: BentoMapLocation = {
  latitude: 37.5665,
  longitude: 126.978,
};

export const getBentoMapExternalUrl = ({
  latitude,
  longitude,
}: BentoMapLocation): string => {
  const url = new URL("https://www.google.com/maps");
  url.searchParams.set("q", `${latitude.toFixed(6)},${longitude.toFixed(6)}`);
  return url.toString();
};

const bentoMapDataSchema = v.strictObject({
  latitude: v.pipe(v.number(), v.minValue(-90), v.maxValue(90)),
  longitude: v.pipe(v.number(), v.minValue(-180), v.maxValue(180)),
  zoom: v.optional(
    v.pipe(
      v.number(),
      v.minValue(BENTO_MAP_ZOOM_MIN),
      v.maxValue(BENTO_MAP_ZOOM_MAX),
    ),
  ),
  caption: v.optional(v.string()),
});

export const bentoMapItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("map"),
  data: bentoMapDataSchema,
  style: v.strictObject({}),
});
