import type { BentoItem } from "@grabbin/domain/bento";
import type {
  GeolocateControl,
  GeolocateControlInstance,
  Map,
  MapRef,
} from "react-map-gl/mapbox";
import { BENTO_MAP_DEFAULT_ZOOM } from "@grabbin/domain/bento-map";
import { useCallback, useEffect, useRef, type ComponentProps } from "react";
import type { BentoCommand } from "../../commands";
import { useBentoMapInteraction } from "./interaction";

type MapItem = Extract<BentoItem, { type: "map" }>;
type BentoMapPendingLocation = Readonly<{
  latitude: number;
  longitude: number;
}>;
type BentoMapControllerProps = Readonly<{
  item: MapItem;
  isInteractive: boolean;
  onCommand: ((command: BentoCommand) => void) | undefined;
  onUnavailableChange: (isUnavailable: boolean) => void;
}>;

function getMapPositionUpdate(
  item: MapItem,
  location: BentoMapPendingLocation,
  zoom: number,
): BentoCommand | undefined {
  if (
    Math.abs(location.latitude - item.data.latitude) < 0.000001 &&
    Math.abs(location.longitude - item.data.longitude) < 0.000001 &&
    Math.abs(zoom - (item.data.zoom ?? BENTO_MAP_DEFAULT_ZOOM)) < 0.001
  ) {
    return undefined;
  }

  return {
    type: "update-data",
    id: item.id,
    itemType: "map",
    data: { ...item.data, ...location, zoom },
  };
}

export const useBentoMapController = ({
  item,
  isInteractive,
  onCommand,
  onUnavailableChange,
}: BentoMapControllerProps) => {
  const mapRef = useRef<MapRef>(null);
  const geolocateRef = useRef<GeolocateControlInstance>(null);
  const hasPendingChanges = useRef(false);
  const pendingLocation = useRef<BentoMapPendingLocation | undefined>(
    undefined,
  );
  const { onOpenChange, onRegisterController } = useBentoMapInteraction();

  const onZoom = useCallback((direction: "in" | "out") => {
    const map = mapRef.current?.getMap();
    if (map === undefined) return;
    hasPendingChanges.current = true;
    pendingLocation.current = undefined;
    if (direction === "in") map.zoomIn();
    else map.zoomOut();
  }, []);
  const onLocate = useCallback(() => void geolocateRef.current?.trigger(), []);
  const onFinish = useCallback(() => {
    const map = mapRef.current?.getMap();
    const location = pendingLocation.current;
    const hasChanges = hasPendingChanges.current;
    hasPendingChanges.current = false;
    pendingLocation.current = undefined;
    if (!hasChanges || map === undefined) return;

    const center = map.getCenter();
    const command = getMapPositionUpdate(
      item,
      {
        latitude: location?.latitude ?? center.lat,
        longitude: location?.longitude ?? center.lng,
      },
      map.getZoom(),
    );
    if (command !== undefined) onCommand?.(command);
  }, [item, onCommand]);

  useEffect(() => {
    onRegisterController({ onFinish, onZoom, onLocate });
    return () => {
      onRegisterController(null);
    };
  }, [onFinish, onLocate, onRegisterController, onZoom]);
  const onRetry = useCallback(() => {
    hasPendingChanges.current = false;
    pendingLocation.current = undefined;
    onUnavailableChange(false);
  }, [onUnavailableChange]);
  const onMoveStart = useCallback<
    NonNullable<ComponentProps<typeof Map>["onMoveStart"]>
  >((event) => {
    if (event.originalEvent === undefined) return;
    hasPendingChanges.current = true;
    pendingLocation.current = undefined;
  }, []);
  const onError = useCallback(() => {
    onUnavailableChange(true);
    onOpenChange(false);
  }, [onOpenChange, onUnavailableChange]);
  const onGeolocate = useCallback<
    NonNullable<ComponentProps<typeof GeolocateControl>["onGeolocate"]>
  >(
    (event) => {
      const location = {
        latitude: event.coords.latitude,
        longitude: event.coords.longitude,
      };
      if (isInteractive) {
        hasPendingChanges.current = true;
        pendingLocation.current = location;
        return;
      }

      const zoom =
        mapRef.current?.getMap().getZoom() ??
        item.data.zoom ??
        BENTO_MAP_DEFAULT_ZOOM;
      const command = getMapPositionUpdate(item, location, zoom);
      if (command !== undefined) onCommand?.(command);
    },
    [isInteractive, item, onCommand],
  );

  return {
    mapRef,
    geolocateRef,
    onRetry,
    onMoveStart,
    onError,
    onGeolocate,
  };
};
