import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoLayoutMode } from "@grabbin/domain/bento-layout";
import { getPublicMediaUrl } from "@/lib/public-media-url";
import { getCropStyle } from "@grabbin/domain/image-crop";
import { Button } from "@grabbin/ui/components/button";
import { Input } from "@grabbin/ui/components/input";
import { LinkBroken } from "@grabbin/ui/components/link-broken";
import { cn } from "@grabbin/ui/lib/utils";
import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import Crop from "lucide-react/icons/crop";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";
import type { BentoCommand } from "../../commands";

type MediaItem = Extract<BentoItem, { type: "media" }>;
type MediaMode = BentoLayoutMode | "responsive";
type MediaContentProps = Readonly<{
  item: MediaItem;
  mode: MediaMode;
  isEditing: boolean;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>;

const isLocalPreviewUrl = (url: string): boolean => url.startsWith("blob:");

function getMediaStyle(item: MediaItem, mode: MediaMode): CSSProperties {
  const fit = item.style.fit ?? "cover";

  if (mode === "responsive") {
    const compactCrop = item.style.crop?.compact;
    const wideCrop = item.style.crop?.wide;
    const compactStyle =
      compactCrop === undefined ? undefined : getCropStyle(compactCrop);
    const wideStyle =
      wideCrop === undefined ? undefined : getCropStyle(wideCrop);

    return {
      objectFit: fit,
      maxWidth: "none",
      "--media-compact-width": compactStyle?.width ?? "100%",
      "--media-compact-height": compactStyle?.height ?? "100%",
      "--media-compact-left": compactStyle?.left ?? "0%",
      "--media-compact-top": compactStyle?.top ?? "0%",
      "--media-wide-width": wideStyle?.width ?? "100%",
      "--media-wide-height": wideStyle?.height ?? "100%",
      "--media-wide-left": wideStyle?.left ?? "0%",
      "--media-wide-top": wideStyle?.top ?? "0%",
    } as CSSProperties;
  }

  const crop = item.style.crop?.[mode];
  return crop === undefined
    ? { objectFit: fit }
    : { ...getCropStyle(crop), objectFit: fit };
}

function MediaSource({
  item,
  mode,
  src,
}: Readonly<{
  item: MediaItem;
  mode: MediaMode;
  src: string;
}>): ReactElement {
  const classNames = cn(
    "pointer-events-none absolute rounded-[inherit]",
    mode === "responsive"
      ? "top-(--media-compact-top) left-(--media-compact-left) h-(--media-compact-height) w-(--media-compact-width) page-wide:top-(--media-wide-top) page-wide:left-(--media-wide-left) page-wide:h-(--media-wide-height) page-wide:w-(--media-wide-width)"
      : "inset-0 size-full",
  );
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
    <div className="image-outline surface-line relative flex h-full min-h-20 items-center justify-center overflow-hidden bg-neutral-50 px-4 text-center text-xs text-muted-foreground/50">
      <span className="flex items-center gap-2">
        <LinkBroken
          aria-hidden="true"
          className="size-6 stroke-3"
        />
      </span>
    </div>
  );
}

function MediaCaption({
  item,
  isInteractive,
  onCommand,
}: Readonly<{
  item: MediaItem;
  isInteractive: boolean;
  onCommand: ((command: BentoCommand) => void) | undefined;
}>): ReactElement | null {
  const [caption, setCaption] = useState(item.data.caption ?? "");
  const trimmedCaption = caption.trim();

  if (isInteractive) {
    return (
      <Input
        data-bento-item-drag-cancel="true"
        value={caption}
        placeholder="caption"
        aria-label="Media caption"
        className="pointer-events-auto h-8 w-fit max-w-[calc(100%-2rem)] min-w-20 rounded-md bg-background px-2 py-0 text-sm font-medium text-foreground shadow-none outline-1 outline-black/10 outline-solid not-focus-visible:hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:hover:bg-background"
        onChange={(event) => {
          setCaption(event.currentTarget.value);
        }}
        onBlur={() => {
          onCommand?.({
            type: "update-data",
            id: item.id,
            itemType: "media",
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
    <p
      data-bento-item-drag-cancel="true"
      className="pointer-events-auto ml-auto max-w-[calc(100%-2rem)] truncate rounded-md bg-background/90 px-2 py-1 text-sm font-medium text-foreground"
    >
      {item.data.caption}
    </p>
  );
}

function MediaCropButton() {
  return (
    <Button
      size={"icon"}
      className={
        "pointer-events-auto inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-item-action text-background transition-colors hover:bg-item-action/90 focus-visible:outline-2 focus-visible:outline-ring"
      }
    >
      <Crop />
    </Button>
  );
}
function MediaLinkButton({
  url,
}: Readonly<{ url: string | undefined }>): ReactElement | null {
  if (url === undefined) return null;

  return (
    <Button
      nativeButton={false}
      size={"icon"}
      className={
        "pointer-events-auto inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-item-action text-background transition-colors hover:bg-item-action/90 focus-visible:outline-2 focus-visible:outline-ring"
      }
      render={
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label="Open media link"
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

function useDisplayedMediaUrl(item: MediaItem): string | undefined {
  const resolvedSrc = isLocalPreviewUrl(item.data.objectKey)
    ? item.data.objectKey
    : getPublicMediaUrl(item.data.objectKey);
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
  onCommand,
}: MediaContentProps): ReactElement {
  const src = useDisplayedMediaUrl(item);
  if (src === undefined || src === "") return <MediaUnavailable />;

  return (
    <div className="image-outline surface-line relative h-full min-h-20 overflow-hidden bg-secondary">
      <MediaSource
        item={item}
        mode={mode}
        src={src}
      />
      <div className="absolute top-4 right-4">
        <MediaCropButton />
      </div>
      <div className="absolute right-4 bottom-4 left-4 z-20 flex items-center justify-between gap-3">
        <MediaCaption
          key={`${item.id}:${item.data.caption ?? ""}`}
          item={item}
          isInteractive={isEditing}
          onCommand={onCommand}
        />
        <MediaLinkButton url={item.data.url} />
      </div>
    </div>
  );
}
