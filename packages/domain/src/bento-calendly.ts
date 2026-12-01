import * as v from "valibot";
import { bentoItemBaseFields } from "./bento-item-base";

const bentoCalendlyDataSchema = v.strictObject({
  eventTypeUri: v.pipe(
    v.string(),
    v.regex(/^https:\/\/api\.calendly\.com\/event_types\/[A-Za-z0-9_-]+$/u),
  ),
  schedulingUrl: v.pipe(
    v.string(),
    v.url(),
    v.check((url) => {
      try {
        const parsedUrl = new URL(url);
        return (
          parsedUrl.protocol === "https:" &&
          parsedUrl.hostname === "calendly.com"
        );
      } catch {
        return false;
      }
    }, "Valid Calendly scheduling URL required."),
  ),
});

export const bentoCalendlyItemSchema = v.strictObject({
  ...bentoItemBaseFields,
  type: v.literal("calendly"),
  data: bentoCalendlyDataSchema,
  style: v.strictObject({}),
});
