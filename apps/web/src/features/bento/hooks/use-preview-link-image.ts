import {
  getOptimizedPublicImageUrl,
  getPublicMediaUrl,
} from "@/lib/public-media-url";
import { BENTO_MEDIA_OBJECT_KEY_PREFIX } from "@grabbin/domain/bento-media";
import { useCallback, useEffect, useRef, useState } from "react";

const getLinkImageSources = (
  imageUrl: string | null,
): Readonly<{
  optimizedSrc: string | undefined;
  originalSrc: string | undefined;
}> => {
  if (imageUrl === "" || imageUrl === null)
    return { optimizedSrc: undefined, originalSrc: undefined };
  if (!imageUrl.startsWith(BENTO_MEDIA_OBJECT_KEY_PREFIX))
    return { optimizedSrc: imageUrl, originalSrc: imageUrl };

  const originalSrc = getPublicMediaUrl(imageUrl);
  return {
    optimizedSrc: getOptimizedPublicImageUrl(imageUrl) ?? originalSrc,
    originalSrc,
  };
};

const revokeObsoletePreviewUrls = (
  previewUrls: Set<string>,
  displayedSrc: string | undefined,
  imageUrl: string | null,
  failedFor: string | undefined,
  isLoading: boolean,
): void => {
  if (isLoading) return;

  for (const previewUrl of previewUrls) {
    if (previewUrl === displayedSrc && failedFor !== imageUrl) continue;
    URL.revokeObjectURL(previewUrl);
    previewUrls.delete(previewUrl);
  }
};

export const usePreviewLinkImage = (imageUrl: string | null) => {
  const { optimizedSrc, originalSrc } = getLinkImageSources(imageUrl);
  const [displayedSrc, setDisplayedSrc] = useState(optimizedSrc);
  const [fallbackFor, setFallbackFor] = useState<string>();
  const [failedFor, setFailedFor] = useState<string>();
  const previewUrlsRef = useRef(new Set<string>());
  const resolvedSrc = fallbackFor === imageUrl ? originalSrc : optimizedSrc;

  const onSourceError = useCallback(
    (source: string) => {
      if (
        source === optimizedSrc &&
        originalSrc !== undefined &&
        originalSrc !== optimizedSrc
      ) {
        setFallbackFor(imageUrl ?? undefined);
        return;
      }
      setFailedFor(imageUrl ?? undefined);
      setDisplayedSrc(undefined);
    },
    [imageUrl, optimizedSrc, originalSrc],
  );

  useEffect(() => {
    if (optimizedSrc?.startsWith("blob:") === true)
      previewUrlsRef.current.add(optimizedSrc);
  }, [optimizedSrc]);

  useEffect(() => {
    let isCancelled = false;
    let image: HTMLImageElement | undefined;
    if (
      resolvedSrc !== undefined &&
      resolvedSrc !== displayedSrc &&
      failedFor !== imageUrl
    ) {
      image = new Image();
      image.addEventListener(
        "load",
        () => {
          if (isCancelled) return;
          setFailedFor(undefined);
          setDisplayedSrc(resolvedSrc);
        },
        { once: true },
      );
      image.addEventListener(
        "error",
        () => {
          if (!isCancelled) onSourceError(resolvedSrc);
        },
        { once: true },
      );
      image.src = resolvedSrc;
    }

    return () => {
      isCancelled = true;
      image?.removeAttribute("src");
    };
  }, [displayedSrc, failedFor, imageUrl, onSourceError, resolvedSrc]);

  useEffect(() => {
    const isLoading =
      resolvedSrc !== undefined &&
      resolvedSrc !== displayedSrc &&
      failedFor !== imageUrl;
    revokeObsoletePreviewUrls(
      previewUrlsRef.current,
      displayedSrc,
      imageUrl,
      failedFor,
      isLoading,
    );
  }, [displayedSrc, failedFor, imageUrl, resolvedSrc]);

  return {
    src:
      optimizedSrc === undefined ||
      imageUrl === null ||
      imageUrl === "" ||
      failedFor === imageUrl ||
      (fallbackFor === imageUrl && displayedSrc === optimizedSrc)
        ? undefined
        : displayedSrc,
    onError: (source: string) => {
      if (source !== optimizedSrc && source !== originalSrc) return;
      onSourceError(source);
    },
  };
};
