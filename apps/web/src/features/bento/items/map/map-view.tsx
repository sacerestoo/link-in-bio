import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement } from "react";
import {
  BENTO_GRID_CONFIG_BY_MODE,
  getAllowedSizePresets,
  getBentoGridWidth,
  getSizePresetDimensions,
  type BentoLayoutMode,
} from "@grabbin/domain/bento-layout";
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
import { PermissionGate } from "@grabbin/ui/components/permission-gate";
import MousePointer2Off from "lucide-react/icons/mouse-pointer-2-off";
import { GeolocateControl, Map } from "react-map-gl/mapbox";
import type { BentoCommand } from "../../commands";
import { useBentoMapController } from "./controller";

type MapItem = Extract<BentoItem, { type: "map" }>;
type BentoMapViewMode = BentoLayoutMode | "responsive";
type BentoMapRenderSize = Readonly<{ width: number; height: number }>;
type BentoMapViewProps = Readonly<{
  item: MapItem;
  mode: BentoMapViewMode;
  accessToken: string;
  isEditing: boolean;
  isInteractive: boolean;
  isUnavailable: boolean;
  onUnavailableChange: (isUnavailable: boolean) => void;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>;
type BentoMapCanvasProps = Pick<
  BentoMapViewProps,
  "item" | "accessToken" | "isEditing" | "isInteractive"
> &
  Pick<
    ReturnType<typeof useBentoMapController>,
    "mapRef" | "geolocateRef" | "onMoveStart" | "onError" | "onGeolocate"
  > & { renderSize: BentoMapRenderSize };

function getBentoMapRenderSize(mode: BentoMapViewMode): BentoMapRenderSize {
  const modes: readonly BentoLayoutMode[] =
    mode === "responsive" ? ["compact", "wide"] : [mode];

  return modes.reduce<BentoMapRenderSize>(
    (maxSize, layoutMode) => {
      const grid = BENTO_GRID_CONFIG_BY_MODE[layoutMode];
      const columnWidth =
        (getBentoGridWidth(layoutMode) - grid.margin[0] * (grid.cols - 1)) /
        grid.cols;

      return getAllowedSizePresets("map").reduce((size, preset) => {
        const dimensions = getSizePresetDimensions(preset, layoutMode);
        return {
          width: Math.max(
            size.width,
            columnWidth * dimensions.width +
              grid.margin[0] * (dimensions.width - 1),
          ),
          height: Math.max(
            size.height,
            grid.rowHeight * dimensions.height +
              grid.margin[1] * (dimensions.height - 1),
          ),
        };
      }, maxSize);
    },
    { width: 0, height: 0 },
  );
}

function MapUnavailable({
  onRetry,
}: Readonly<{ onRetry: () => void }>): ReactElement {
  return (
    <div className="image-outline surface-line relative flex h-full min-h-20 items-center justify-center overflow-hidden bg-neutral-50 px-4 text-center text-xs text-muted-foreground/50">
      <span className="flex flex-col items-center gap-2">
        <MousePointer2Off
          aria-hidden="true"
          className="size-6 stroke-3"
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onRetry}
          className={"rounded-full"}
        >
          Retry
        </Button>
      </span>
    </div>
  );
}

export default function BentoMapView({
  item,
  mode,
  accessToken,
  isEditing,
  isInteractive,
  isUnavailable,
  onUnavailableChange,
  onCommand,
}: BentoMapViewProps): ReactElement {
  const controller = useBentoMapController({
    item,
    isInteractive,
    onCommand,
    onUnavailableChange,
  });

  if (isUnavailable) return <MapUnavailable onRetry={controller.onRetry} />;
  const renderSize = getBentoMapRenderSize(mode);

  return (
    <div
      data-bento-map-view="true"
      className="image-outline surface-line absolute inset-0 overflow-hidden"
    >
      <BentoMapCanvas
        item={item}
        accessToken={accessToken}
        isEditing={isEditing}
        isInteractive={isInteractive}
        renderSize={renderSize}
        mapRef={controller.mapRef}
        geolocateRef={controller.geolocateRef}
        onMoveStart={controller.onMoveStart}
        onError={controller.onError}
        onGeolocate={controller.onGeolocate}
      />
      <MapCenterPin />
    </div>
  );
}

function BentoMapCanvas({
  item,
  accessToken,
  isEditing,
  isInteractive,
  renderSize,
  mapRef,
  geolocateRef,
  onMoveStart,
  onError,
  onGeolocate,
}: BentoMapCanvasProps): ReactElement {
  return (
    <div
      className="absolute top-1/2 left-1/2"
      style={{
        width: renderSize.width,
        height: renderSize.height,
        transform: "translate(-50%, -50%)",
      }}
    >
      <Map
        key={item.id}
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
        onMoveStart={onMoveStart}
        onError={onError}
      >
        <PermissionGate
          allowed={isEditing}
          whenAllowed={
            <GeolocateControl
              ref={geolocateRef}
              position="top-right"
              showButton={false}
              showUserLocation={false}
              showAccuracyCircle={false}
              trackUserLocation={false}
              onGeolocate={onGeolocate}
            />
          }
        />
      </Map>
    </div>
  );
}

function MapCenterPin(): ReactElement {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
    >
      <span className="bento-map-center-pin-pulse absolute size-12 rounded-full bg-brand/35 motion-safe:animate-ping" />
      <span className="relative size-7 rounded-full bg-white p-1 shadow-large">
        <span className="block size-full rounded-full bg-brand" />
      </span>
    </div>
  );
}
