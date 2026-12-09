import type { GithubGraph } from "@foundly/contracts/link-view";
import { cn } from "@foundly/ui/lib/utils";
import { useEffect, useRef, useState, type ReactElement } from "react";
import type { LinkMediaPreset } from "./types";

const GRAPH_WEEK_LIMITS = {
  landscape: 16,
  portrait: 12,
  squareLarge: 26,
} satisfies Record<LinkMediaPreset, number>;

export function GithubContributionGraph({
  graph,
  preset,
  className,
}: Readonly<{
  graph: GithubGraph;
  preset: LinkMediaPreset;
  className?: string;
}>): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return () => {};
    const updateSize = (): void => {
      setSize({ width: container.clientWidth, height: container.clientHeight });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, []);

  const gap = 8;
  const availableCellHeight = (size.height - gap * 6) / 7;
  const fittingWeekCount =
    availableCellHeight > 0
      ? Math.floor((size.width + gap) / (availableCellHeight + gap))
      : 0;
  const weekCount = Math.min(
    GRAPH_WEEK_LIMITS[preset],
    graph.weeks.length,
    Math.max(0, fittingWeekCount),
  );
  const weeks = graph.weeks.slice(-weekCount);
  const cellSize =
    weekCount > 0 && size.height > 0
      ? Math.min(
          (size.width - gap * (weekCount - 1)) / weekCount,
          availableCellHeight,
        )
      : 0;
  const cells = weeks.flatMap((week, weekIndex) =>
    week.days.slice(0, 7).map((day, dayIndex) => ({
      day,
      key: `${weekIndex}-${dayIndex}`,
    })),
  );

  return (
    <div
      role="img"
      aria-label="GitHub contribution graph"
      className={cn(
        "size-full min-h-0 min-w-0 overflow-hidden rounded-lg p-1",
        className,
      )}
    >
      <div
        ref={containerRef}
        className="flex size-full min-h-0 min-w-0 items-center justify-center"
      >
        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${weeks.length}, ${cellSize}px)`,
            gridTemplateRows: `repeat(7, ${cellSize}px)`,
            gridAutoFlow: "column",
            gap,
          }}
        >
          {cells.map(({ day, key }) => (
            <span
              key={key}
              aria-hidden="true"
              className="size-full min-w-0 rounded-xs"
              style={{ backgroundColor: day?.color ?? "transparent" }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
