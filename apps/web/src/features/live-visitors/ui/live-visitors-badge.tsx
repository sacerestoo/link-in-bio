import { useLiveVisitorCount } from "@/features/live-visitors/hooks/use-live-visitor-count";
import { Badge } from "@grabbin/ui/components/badge";

export function LiveVisitorsBadge() {
  const count = useLiveVisitorCount();
  if (count === undefined) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-4 z-50"
      aria-live="polite"
    >
      <Badge
        size={"2xl"}
        variant={"secondary"}
        className="flex flex-row items-center gap-1.5 px-4 py-4"
      >
        <span>👀</span>
        <span>{count} online</span>
      </Badge>
    </div>
  );
}
