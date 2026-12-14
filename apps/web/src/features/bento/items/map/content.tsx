import type { BentoItem } from "@foundly/domain/bento";
import type { BentoLayoutMode } from "@foundly/domain/bento-layout";
import { getBentoMapExternalUrl } from "@foundly/domain/bento-map";
import { Button } from "@foundly/ui/components/button";
import { Input } from "@foundly/ui/components/input";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import { cn } from "@foundly/ui/lib/utils";
import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import {
  Fragment,
  lazy,
  Suspense,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
import type { BentoCommand } from "../../commands";
import { BentoDemoContext } from "../../demo-context";
import { useBentoMapInteraction } from "./interaction";

type MapItem = Extract<BentoItem, { type: "map" }>;
type MapContentProps = Readonly<{
  item: MapItem;
  mode: BentoLayoutMode;
  isEditing: boolean;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>;

const BentoMapView = lazy(() => import("./map-view"));

function MapFallback(): ReactElement {
  return (
    <div className="image-outline surface-line relative flex h-full min-h-20 items-center justify-center overflow-hidden bg-neutral-50 px-4 text-center text-xs text-muted-foreground/50" />
  );
}

function MapCaption({
  item,
  isEditing,
  onCommand,
}: Readonly<{
  item: MapItem;
  isEditing: boolean;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>): ReactElement | null {
  const [caption, setCaption] = useState(item.data.caption ?? "");
  const trimmedCaption = caption.trim();

  if (isEditing) {
    return (
      <Input
        value={caption}
        placeholder="Caption"
        aria-label="Map caption"
        autoComplete="off"
        data-bento-item-drag-cancel="true"
        className="pointer-events-auto h-8 w-fit max-w-[calc(100%-2.5rem)] min-w-24 rounded-md border-0 bg-background px-2 text-sm font-medium text-foreground shadow-none outline-1 outline-black/10 outline-solid not-focus-visible:hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:hover:bg-background"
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
    <p className="flex h-8 w-full max-w-[calc(100%-2.5rem)] min-w-24 items-center truncate rounded-md bg-background/90 px-2 py-1 text-sm font-medium text-foreground">
      {trimmedCaption}
    </p>
  );
}

export function MapContent({
  item,
  mode,
  isEditing,
  onCommand,
}: MapContentProps): ReactElement {
  const isDemo = useContext(BentoDemoContext);
  const mapboxAccessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN ?? "";
  const frameRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [isMapUnavailable, setIsMapUnavailable] = useState(false);
  const { isOpen } = useBentoMapInteraction();
  const hasMapToken = mapboxAccessToken !== "";
  const isInteractive = isEditing && isNearViewport && isOpen;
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
      className={cn(
        "relative h-full min-h-24 overflow-hidden rounded-[inherit] bg-secondary",
        isEditing && !isOpen
          ? "bento-item-drag-handle cursor-grab active:cursor-grabbing"
          : "",
      )}
      data-bento-map-grab-enabled={isEditing && !isOpen ? "true" : undefined}
      data-bento-map-location-editing={isInteractive ? "true" : undefined}
    >
      <PermissionGate
        allowed={shouldRenderMap}
        whenAllowed={
          <Fragment>
            <Suspense fallback={<MapFallback />}>
              <BentoMapView
                item={item}
                mode={mode}
                accessToken={mapboxAccessToken}
                isEditing={isEditing}
                isInteractive={isInteractive}
                isUnavailable={isMapUnavailable}
                onUnavailableChange={setIsMapUnavailable}
                onCommand={onCommand}
              />
            </Suspense>
            <div
              hidden={isMapUnavailable}
              className="pointer-events-none absolute right-3 bottom-4 left-4 z-20 flex min-w-0 items-center justify-between gap-3 text-white"
            >
              <div
                className={cn("min-w-0", isEditing ? "" : "w-44 max-w-full")}
              >
                <MapCaption
                  key={`${item.id}:${item.data.caption ?? ""}`}
                  item={item}
                  isEditing={isEditing}
                  onCommand={onCommand}
                />
              </div>
              {!isDemo && <MapExternalAction item={item} />}
            </div>
          </Fragment>
        }
        whenDenied={<MapFallback />}
      />
    </div>
  );
}

function MapExternalAction({
  item,
}: Readonly<{ item: MapItem }>): ReactElement {
  return (
    <Button
      nativeButton={false}
      size={"icon"}
      className={
        "pointer-events-auto absolute right-0 bottom-0 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-item-action text-background transition-colors hover:bg-item-action/90 focus-visible:outline-2 focus-visible:outline-ring"
      }
      render={
        <a
          href={getBentoMapExternalUrl(item.data)}
          target="_blank"
          rel="noreferrer"
          aria-label="Open location in Google Maps"
          data-bento-item-drag-cancel="true"
        />
      }
    >
      <ArrowUpRight
        aria-hidden="true"
        className="size-4"
      />
    </Button>
  );
}
