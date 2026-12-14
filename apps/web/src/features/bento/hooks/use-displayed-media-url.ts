import type { BentoItem } from "@foundly/domain/bento";
import {
  getOptimizedPublicImageUrl,
  getPublicMediaUrl,
} from "@/lib/public-media-url";
import { useContext, useCallback, useEffect, useRef, useState } from "react";
import { BentoDemoContext } from "../demo-context";

type MediaItem = Extract<BentoItem, { type: "media" }>;

const isLocalPreviewUrl = (url: string): boolean => url.startsWith("blob:");

function preloadMedia(
  src: string,
  isVideo: boolean,
  onLoaded: () => void,
  onFailed: () => void,
): () => void {
  if (isVideo) {
    const preloader = document.createElement("video");
    preloader.preload = "auto";
    preloader.addEventListener("loadeddata", onLoaded, { once: true });
    preloader.addEventListener("error", onFailed, { once: true });
    preloader.src = src;
    preloader.load();

    return () => {
      preloader.removeEventListener("loadeddata", onLoaded);
      preloader.removeEventListener("error", onFailed);
      preloader.removeAttribute("src");
      preloader.load();
    };
  }

  const preloader = new Image();
  preloader.addEventListener("load", onLoaded, { once: true });
  preloader.addEventListener("error", onFailed, { once: true });
  preloader.src = src;

  return () => {
    preloader.removeEventListener("load", onLoaded);
    preloader.removeEventListener("error", onFailed);
  };
}

export const useDisplayedMediaUrl = (
  item: MediaItem,
): Readonly<{
  src: string | undefined;
  onError: () => void;
}> => {
  const isVideo = item.data.mimeType.startsWith("video/");
  const isLocalPreview =
    useContext(BentoDemoContext) || isLocalPreviewUrl(item.data.objectKey);
  const originalSrc = isLocalPreview
    ? item.data.objectKey
    : getPublicMediaUrl(item.data.objectKey);
  const optimizedSrc =
    isLocalPreview || isVideo
      ? originalSrc
      : (getOptimizedPublicImageUrl(item.data.objectKey) ?? originalSrc);
  const [originalFallbackFor, setOriginalFallbackFor] = useState<string>();
  const resolvedSrc =
    originalFallbackFor === optimizedSrc ? originalSrc : optimizedSrc;
  const [displayedSrc, setDisplayedSrc] = useState(optimizedSrc);
  const [failedSrc, setFailedSrc] = useState<string>();
  const onSourceError = useCallback(
    (source: string) => {
      if (
        source === optimizedSrc &&
        originalSrc !== undefined &&
        originalSrc !== optimizedSrc
      ) {
        setFailedSrc(source);
        setOriginalFallbackFor(optimizedSrc);
        return;
      }

      setFailedSrc(source);
    },
    [optimizedSrc, originalSrc],
  );
  const previewSrcRef = useRef(
    optimizedSrc !== undefined && isLocalPreviewUrl(optimizedSrc)
      ? optimizedSrc
      : undefined,
  );

  useEffect(() => {
    let isCancelled = false;
    let cancelPreload = () => {};

    if (
      resolvedSrc !== undefined &&
      resolvedSrc !== displayedSrc &&
      failedSrc !== resolvedSrc
    ) {
      const onLoaded = () => {
        if (isCancelled) return;
        setFailedSrc(undefined);
        if (isLocalPreviewUrl(resolvedSrc)) previewSrcRef.current = resolvedSrc;
        setDisplayedSrc(resolvedSrc);
      };
      const onFailed = () => {
        if (isCancelled) return;
        onSourceError(resolvedSrc);
      };
      cancelPreload = preloadMedia(resolvedSrc, isVideo, onLoaded, onFailed);
    }

    return () => {
      isCancelled = true;
      cancelPreload();
    };
  }, [displayedSrc, failedSrc, isVideo, onSourceError, resolvedSrc]);

  useEffect(() => {
    if (
      displayedSrc !== undefined &&
      isLocalPreviewUrl(displayedSrc) &&
      failedSrc !== resolvedSrc
    ) {
      return;
    }
    const previewUrl = previewSrcRef.current;
    if (previewUrl === undefined) return;

    URL.revokeObjectURL(previewUrl);
    previewSrcRef.current = undefined;
  }, [displayedSrc, failedSrc, resolvedSrc]);

  return {
    src:
      failedSrc === displayedSrc || failedSrc === resolvedSrc
        ? undefined
        : displayedSrc,
    onError: () => {
      if (displayedSrc !== undefined) onSourceError(displayedSrc);
    },
  };
};
