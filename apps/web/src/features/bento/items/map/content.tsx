import type { BentoItem } from "@grabbin/domain/bento";
import { getBentoMapExternalUrl } from "@grabbin/domain/bento-map";
import { Input } from "@grabbin/ui/components/input";
import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
import type { BentoCommand } from "../../commands";

type MapItem = Extract<BentoItem, { type: "map" }>;
type MapContentProps = Readonly<{
  item: MapItem;
  isEditing: boolean;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>;

const BentoMapView = lazy(() => import("./map-view"));

function MapFallback({ item }: Readonly<{ item: MapItem }>): ReactElement {
  return (
    <div className="flex size-full min-h-24 items-center justify-center bg-secondary p-4 text-center">
      <div className="max-w-xs space-y-1">
        <p className="text-sm font-semibold">Map unavailable</p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {item.data.latitude.toFixed(5)}, {item.data.longitude.toFixed(5)}
        </p>
      </div>
    </div>
  );
}

function MapCaption({
  item,
  isInteractive,
  onCommand,
}: Readonly<{
  item: MapItem;
  isInteractive: boolean;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>): ReactElement | null {
  const [caption, setCaption] = useState(item.data.caption ?? "");
  const trimmedCaption = caption.trim();

  if (isInteractive) {
    return (
      <Input
        value={caption}
        placeholder="Caption"
        aria-label="Map caption"
        className="pointer-events-auto h-8 w-fit max-w-[calc(100%-2.5rem)] min-w-24 rounded-md border-0 bg-background px-2 text-sm font-medium text-foreground shadow-none outline-1 outline-black/10 outline-solid"
        onChange={(event) => {
          setCaption(event.currentTarget.value);
        }}
        onBlur={() => {
          onCommand?.({
            type: "update-data",
            id: item.id,
            itemType: "map",
            data: { ...item.data, caption: trimmedCaption || undefined },
          });
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
    );
  }

  return trimmedCaption === "" ? null : (
    <p className="min-w-0 truncate rounded-md bg-background/90 px-2 py-1 text-sm font-medium text-foreground">
      {trimmedCaption}
    </p>
  );
}

export function MapContent({
  item,
  isEditing,
  onCommand,
}: MapContentProps): ReactElement {
  const mapboxAccessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN ?? "";
  const frameRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const hasMapToken = mapboxAccessToken !== "";
  const isInteractive = isEditing && isNearViewport;
  const shouldRenderMap = hasMapToken && isNearViewport;

  useEffect(() => {
    const frame = frameRef.current;
    const observer =
      frame === null || !hasMapToken || isInteractive
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              if (entry?.isIntersecting) {
                setIsNearViewport(true);
                observer?.disconnect();
              }
            },
            { rootMargin: "240px" },
          );
    if (observer !== null && frame !== null) observer.observe(frame);
    return () => {
      observer?.disconnect();
    };
  }, [hasMapToken, isInteractive]);

  return (
    <div
      ref={frameRef}
      className="relative h-full min-h-24 overflow-hidden bg-secondary"
      data-bento-map-location-editing={isInteractive ? "true" : undefined}
    >
      {isEditing ? (
        <div
          aria-hidden="true"
          className="bento-item-drag-handle absolute inset-x-0 top-0 z-30 h-2 cursor-grab active:cursor-grabbing"
        />
      ) : null}
      {shouldRenderMap ? (
        <Suspense fallback={<MapFallback item={item} />}>
          <BentoMapView
            item={item}
            accessToken={mapboxAccessToken}
            isInteractive={isInteractive}
            onCommand={onCommand}
          />
        </Suspense>
      ) : (
        <MapFallback item={item} />
      )}
      {shouldRenderMap ? <MapCenterPin /> : null}
      {isEditing ? null : <MapExternalAction item={item} />}
      <div className="pointer-events-none absolute right-3 bottom-4 left-4 z-20 flex min-w-0 items-center gap-3 text-white">
        <MapCaption
          key={`${item.id}:${item.data.caption ?? ""}`}
          item={item}
          isInteractive={isInteractive}
          onCommand={onCommand}
        />
      </div>
    </div>
  );
}

function MapCenterPin(): ReactElement {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
    >
      <span className="absolute size-12 rounded-full bg-brand/35 motion-safe:animate-ping" />
      <span className="relative size-7 rounded-full bg-white p-1 shadow-large">
        <span className="block size-full rounded-full bg-brand" />
      </span>
    </div>
  );
}

function MapExternalAction({
  item,
}: Readonly<{ item: MapItem }>): ReactElement {
  return (
    <a
      href={getBentoMapExternalUrl(item.data)}
      target="_blank"
      rel="noreferrer"
      aria-label="Open location in Google Maps"
      className="absolute top-3 left-3 z-20 inline-flex size-7 items-center justify-center rounded-full bg-white/80 text-foreground transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-ring"
    >
      <ArrowUpRight
        aria-hidden="true"
        className="size-4"
      />
    </a>
  );
}
