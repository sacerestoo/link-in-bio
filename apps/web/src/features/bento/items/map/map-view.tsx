import type { BentoItem } from "@grabbin/domain/bento";
import {
  BENTO_MAP_DEFAULT_ZOOM,
  BENTO_MAP_ZOOM_MAX,
  BENTO_MAP_ZOOM_MIN,
} from "@grabbin/domain/bento-map";
import {
  BENTO_MAPBOX_STYLE_CONFIG,
  BENTO_MAPBOX_STYLE_URL,
} from "@grabbin/domain/bento-map-style";
import { Button } from "@grabbin/ui/components/button";
import Minus from "lucide-react/icons/minus";
import Plus from "lucide-react/icons/plus";
import { useRef, useState, type ReactElement } from "react";
import { Map, type MapRef } from "react-map-gl/mapbox";
import type { BentoCommand } from "../../commands";

type MapItem = Extract<BentoItem, { type: "map" }>;
type BentoMapViewProps = Readonly<{
  item: MapItem;
  accessToken: string;
  isInteractive: boolean;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>;

function MapUnavailable({
  onRetry,
}: Readonly<{ onRetry: () => void }>): ReactElement {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-3 bg-secondary p-4 text-center">
      <p className="text-sm text-muted-foreground">Couldn’t load the map.</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRetry}
      >
        Retry
      </Button>
    </div>
  );
}

function MapControls({
  onZoom,
}: Readonly<{ onZoom: (direction: "in" | "out") => void }>): ReactElement {
  return (
    <div className="absolute top-3 right-3 z-10 flex flex-col gap-1 rounded-lg bg-background/90 p-1 shadow-default">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Zoom in"
        onClick={() => {
          onZoom("in");
        }}
      >
        <Plus
          aria-hidden="true"
          className="size-4"
        />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Zoom out"
        onClick={() => {
          onZoom("out");
        }}
      >
        <Minus
          aria-hidden="true"
          className="size-4"
        />
      </Button>
    </div>
  );
}

export default function BentoMapView({
  item,
  accessToken,
  isInteractive,
  onCommand,
}: BentoMapViewProps): ReactElement {
  const mapRef = useRef<MapRef>(null);
  const hasUserMovement = useRef(false);
  const [hasMapError, setHasMapError] = useState(false);
  const [mapRevision, setMapRevision] = useState(0);

  const onZoom = (direction: "in" | "out") => {
    const map = mapRef.current?.getMap();
    if (map === undefined) return;
    hasUserMovement.current = true;
    if (direction === "in") map.zoomIn();
    else map.zoomOut();
  };
  const onRetry = () => {
    hasUserMovement.current = false;
    setHasMapError(false);
    setMapRevision((revision) => revision + 1);
  };

  if (hasMapError) return <MapUnavailable onRetry={onRetry} />;

  return (
    <div className="absolute inset-0">
      <Map
        key={`${item.id}:${item.data.latitude}:${item.data.longitude}:${item.data.zoom ?? ""}:${mapRevision}`}
        ref={mapRef}
        {...({ config: BENTO_MAPBOX_STYLE_CONFIG } as const)}
        mapboxAccessToken={accessToken}
        mapStyle={BENTO_MAPBOX_STYLE_URL}
        initialViewState={{
          latitude: item.data.latitude,
          longitude: item.data.longitude,
          zoom: item.data.zoom ?? BENTO_MAP_DEFAULT_ZOOM,
        }}
        interactive={isInteractive}
        dragPan={isInteractive}
        scrollZoom={isInteractive}
        boxZoom={isInteractive}
        doubleClickZoom={isInteractive}
        keyboard={isInteractive}
        touchZoomRotate={isInteractive}
        dragRotate={false}
        touchPitch={false}
        pitch={0}
        maxPitch={0}
        minZoom={BENTO_MAP_ZOOM_MIN}
        maxZoom={BENTO_MAP_ZOOM_MAX}
        projection="mercator"
        style={{ width: "100%", height: "100%" }}
        onMoveStart={(event) => {
          if (event.originalEvent !== undefined) hasUserMovement.current = true;
        }}
        onMoveEnd={(event) => {
          if (!isInteractive || !hasUserMovement.current) return;
          hasUserMovement.current = false;
          onCommand?.({
            type: "update-data",
            id: item.id,
            itemType: "map",
            data: {
              ...item.data,
              latitude: event.viewState.latitude,
              longitude: event.viewState.longitude,
              zoom: event.viewState.zoom,
            },
          });
        }}
        onError={() => {
          setHasMapError(true);
        }}
      />
      {isInteractive ? <MapControls onZoom={onZoom} /> : null}
    </div>
  );
}
