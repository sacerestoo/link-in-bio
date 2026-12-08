import { WIDE_LAYOUT_BASE_WIDTH_REM } from "@foundly/domain/bento-layout";
import { useSyncExternalStore } from "react";

export type PageLayoutMode = "wide" | "compact" | "preview";

const wideQuery = `(min-width: ${WIDE_LAYOUT_BASE_WIDTH_REM}rem)`;
const listeners = new Set<() => void>();
let previewCompact = false;

function subscribeToLayoutMode(onChange: () => void): () => void {
  const query = window.matchMedia(wideQuery);
  query.addEventListener("change", onChange);
  listeners.add(onChange);
  return () => {
    query.removeEventListener("change", onChange);
    listeners.delete(onChange);
  };
}

function getLayoutMode(): PageLayoutMode {
  if (!window.matchMedia(wideQuery).matches) {
    return "compact";
  }
  return previewCompact ? "preview" : "wide";
}

function getServerLayoutMode(): null {
  return null;
}

export const togglePreview = (): void => {
  previewCompact = !previewCompact;
  for (const listener of listeners) {
    listener();
  }
};

export const useLayoutMode = (): PageLayoutMode | null => {
  return useSyncExternalStore(
    subscribeToLayoutMode,
    getLayoutMode,
    getServerLayoutMode,
  );
};
