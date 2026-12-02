import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement } from "react";
import { cn } from "@grabbin/ui/lib/utils";
import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import CalendarDays from "lucide-react/icons/calendar-days";

type CalendlyItem = Extract<BentoItem, { type: "calendly" }>;

export function CalendlyContent({
  item,
  isEditing,
}: Readonly<{ item: CalendlyItem; isEditing: boolean }>): ReactElement {
  const content = (
    <div
      className={cn(
        "flex h-full min-h-24 min-w-0 items-center gap-3 bg-secondary p-4",
        isEditing
          ? "bento-item-drag-handle cursor-grab active:cursor-grabbing"
          : undefined,
      )}
    >
      <CalendarDays
        aria-hidden="true"
        className="size-6 shrink-0 text-primary"
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium">Schedule an event</p>
        <p className="mt-1 text-sm leading-relaxed break-all text-muted-foreground">
          {new URL(item.data.schedulingUrl).hostname}
        </p>
      </div>
      {isEditing ? null : (
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
      )}
    </div>
  );

  return isEditing ? (
    content
  ) : (
    <a
      className="block h-full rounded-[inherit] focus-visible:outline-2 focus-visible:outline-ring"
      href={item.data.schedulingUrl}
      rel="noreferrer"
      target="_blank"
    >
      {content}
    </a>
  );
}
