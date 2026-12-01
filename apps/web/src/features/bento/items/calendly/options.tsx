import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoCommand } from "../../commands";
import {
  BentoOptionDraftField,
  getBentoItemValidationError,
} from "../shared/options";

type CalendlyItem = Extract<BentoItem, { type: "calendly" }>;

export function CalendlyOptions({
  item,
  onCommand,
}: Readonly<{
  item: CalendlyItem;
  onCommand: (command: BentoCommand) => void;
}>) {
  const commitEventTypeUri = (eventTypeUri: string | undefined) => {
    if (eventTypeUri === undefined) return "Enter the Calendly event type URL.";
    const data = { ...item.data, eventTypeUri };
    const error = getBentoItemValidationError({ ...item, data });
    if (error !== undefined)
      return "Enter a Calendly event type URL from api.calendly.com.";
    onCommand({ type: "update-data", id: item.id, itemType: "calendly", data });
    return null;
  };
  const commitSchedulingUrl = (schedulingUrl: string | undefined) => {
    if (schedulingUrl === undefined)
      return "Enter the Calendly scheduling URL.";
    const data = { ...item.data, schedulingUrl };
    const error = getBentoItemValidationError({ ...item, data });
    if (error !== undefined) return "Enter a scheduling URL on calendly.com.";
    onCommand({ type: "update-data", id: item.id, itemType: "calendly", data });
    return null;
  };

  return (
    <div className="flex flex-col gap-4">
      <BentoOptionDraftField
        id={`${item.id}-event-type-uri`}
        key={`${item.id}-event:${item.data.eventTypeUri}`}
        label="Event type URL"
        type="url"
        value={item.data.eventTypeUri}
        required
        onCommit={commitEventTypeUri}
      />
      <BentoOptionDraftField
        id={`${item.id}-scheduling-url`}
        key={`${item.id}-schedule:${item.data.schedulingUrl}`}
        label="Scheduling URL"
        type="url"
        value={item.data.schedulingUrl}
        required
        onCommit={commitSchedulingUrl}
      />
    </div>
  );
}
