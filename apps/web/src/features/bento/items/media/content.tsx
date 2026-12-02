import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoLayoutMode } from "@grabbin/domain/bento-layout";
import { getCropStyle } from "@grabbin/domain/image-crop";
import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import ImageOff from "lucide-react/icons/image-off";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";

type MediaItem = Extract<BentoItem, { type: "media" }>;
type MediaMode = BentoLayoutMode | "responsive";
type MediaContentProps = Readonly<{
  item: MediaItem;
  mode: MediaMode;
  isEditing: boolean;
  onResolveMediaUrl: (objectKey: string) => string | undefined;
}>;

const isLocalPreviewUrl = (url: string): boolean => url.startsWith("blob:");

function getMediaStyle(item: MediaItem, mode: BentoLayoutMode): CSSProperties {
  const crop = item.style.crop?.[mode];
  const fit = item.style.fit ?? "cover";
  return crop === undefined
    ? { objectFit: fit }
    : { ...getCropStyle(crop), objectFit: fit };
}

function MediaSource({
  item,
  mode,
  src,
  className,
}: Readonly<{
  item: MediaItem;
  mode: BentoLayoutMode;
  src: string;
  className?: string;
}>): ReactElement {
  const classNames = `pointer-events-none absolute inset-0 size-full ${className ?? ""}`;
  const style = getMediaStyle(item, mode);

  return item.data.mimeType.startsWith("video/") ? (
    <video
      aria-label={item.data.caption ?? "Video"}
      autoPlay
      className={classNames}
      loop
      muted
      playsInline
      preload="metadata"
      src={src}
      style={style}
    />
  ) : (
    <img
      alt={item.data.caption ?? "Media item"}
      className={classNames}
      loading="lazy"
      referrerPolicy="no-referrer"
      src={src}
      style={style}
    />
  );
}

function MediaUnavailable(): ReactElement {
  return (
    <div className="flex h-full min-h-20 items-center justify-center bg-secondary px-4 text-center text-sm text-muted-foreground">
      <span className="flex items-center gap-2">
        <ImageOff
          aria-hidden="true"
          className="size-4"
        />
        Media preview unavailable
      </span>
    </div>
  );
}

function useDisplayedMediaUrl(
  item: MediaItem,
  onResolveMediaUrl: MediaContentProps["onResolveMediaUrl"],
): string | undefined {
  const resolvedSrc = isLocalPreviewUrl(item.data.objectKey)
    ? item.data.objectKey
    : onResolveMediaUrl(item.data.objectKey);
  const [displayedSrc, setDisplayedSrc] = useState(resolvedSrc);
  const previewSrcRef = useRef(
    resolvedSrc !== undefined && isLocalPreviewUrl(resolvedSrc)
      ? resolvedSrc
      : undefined,
  );
  const isVideo = item.data.mimeType.startsWith("video/");

  useEffect(() => {
    let isCancelled = false;
    let cancelPreload = () => {};

    if (resolvedSrc !== undefined && resolvedSrc !== displayedSrc) {
      const onLoaded = () => {
        if (isCancelled) return;
        if (isLocalPreviewUrl(resolvedSrc)) previewSrcRef.current = resolvedSrc;
        setDisplayedSrc(resolvedSrc);
      };

      if (isVideo) {
        const preloader = document.createElement("video");
        preloader.preload = "auto";
        preloader.addEventListener("loadeddata", onLoaded, { once: true });
        preloader.src = resolvedSrc;
        preloader.load();

        cancelPreload = () => {
          preloader.removeEventListener("loadeddata", onLoaded);
          preloader.removeAttribute("src");
          preloader.load();
        };
      } else {
        const preloader = new Image();
        preloader.addEventListener("load", onLoaded, { once: true });
        preloader.src = resolvedSrc;

        cancelPreload = () => {
          preloader.removeEventListener("load", onLoaded);
        };
      }
    }

    return () => {
      isCancelled = true;
      cancelPreload();
    };
  }, [displayedSrc, isVideo, resolvedSrc]);

  useEffect(() => {
    if (displayedSrc === undefined || isLocalPreviewUrl(displayedSrc)) return;
    const previewUrl = previewSrcRef.current;
    if (previewUrl === undefined) return;

    URL.revokeObjectURL(previewUrl);
    previewSrcRef.current = undefined;
  }, [displayedSrc]);

  return displayedSrc;
}

export function MediaContent({
  item,
  mode,
  isEditing,
  onResolveMediaUrl,
}: MediaContentProps): ReactElement {
  const src = useDisplayedMediaUrl(item, onResolveMediaUrl);
  if (src === undefined || src === "") return <MediaUnavailable />;

  return (
    <div className="relative h-full min-h-20 overflow-hidden bg-secondary">
      {mode === "responsive" ? (
        <>
          <MediaSource
            item={item}
            mode="compact"
            src={src}
            className="page-wide:hidden"
          />
          <MediaSource
            item={item}
            mode="wide"
            src={src}
            className="hidden page-wide:block"
          />
        </>
      ) : (
        <MediaSource
          item={item}
          mode={mode}
          src={src}
        />
      )}
      {item.data.caption !== undefined && item.data.caption.trim() !== "" ? (
        <p className="absolute bottom-4 left-4 max-w-[calc(100%-4.5rem)] truncate rounded-md bg-background/90 px-2 py-1 text-sm font-medium text-foreground">
          {item.data.caption}
        </p>
      ) : null}
      {item.data.url !== undefined && !isEditing ? (
        <a
          href={item.data.url}
          target="_blank"
          rel="noreferrer"
          aria-label="Open media link"
          className="absolute right-3 bottom-3 inline-flex size-7 items-center justify-center rounded-full bg-white/80 text-foreground transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-ring"
        >
          <ArrowUpRight
            aria-hidden="true"
            className="size-4"
          />
        </a>
      ) : null}
    </div>
  );
}
