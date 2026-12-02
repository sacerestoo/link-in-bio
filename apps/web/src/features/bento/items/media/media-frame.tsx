import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoLayoutMode } from "@grabbin/domain/bento-layout";
import {
  getCropStyle,
  type ImageCrop,
  type ImageDimensions,
} from "@grabbin/domain/image-crop";
import { Button } from "@grabbin/ui/components/button";
import { ImageCropEditor } from "@grabbin/ui/components/image-crop-editor";
import { toast } from "@grabbin/ui/components/toast";
import { cn } from "@grabbin/ui/lib/utils";
import Crop from "lucide-react/icons/crop";
import {
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import type { BentoCommand } from "../../commands";

type MediaItem = Extract<BentoItem, { type: "media" }>;
type MediaMode = BentoLayoutMode | "responsive";
type MediaFrameProps = Readonly<{
  item: MediaItem;
  mode: MediaMode;
  src: string;
  isEditing: boolean;
  children: ReactNode;
  onCommand: ((command: BentoCommand) => void) | undefined;
  onError: () => void;
}>;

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
  isCropOpen,
  onLoad,
  onError,
}: Readonly<{
  item: MediaItem;
  mode: MediaMode;
  src: string;
  isCropOpen: boolean;
  onLoad: (dimensions: ImageDimensions) => void;
  onError: () => void;
}>): ReactElement {
  const classNames = cn(
    "pointer-events-none absolute rounded-[inherit] object-cover",
    isCropOpen ? "invisible" : undefined,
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
      onLoadedMetadata={(event) => {
        onLoad({
          width: event.currentTarget.videoWidth,
          height: event.currentTarget.videoHeight,
        });
      }}
      onError={onError}
    />
  ) : (
    <img
      alt={item.data.caption ?? "Media item"}
      className={classNames}
      loading="lazy"
      referrerPolicy="no-referrer"
      src={src}
      style={style}
      onLoad={(event) => {
        onLoad({
          width: event.currentTarget.naturalWidth,
          height: event.currentTarget.naturalHeight,
        });
      }}
      onError={onError}
    />
  );
}

function MediaCropButton({
  isOpen,
  isSaving,
  onClick,
}: Readonly<{
  isOpen: boolean;
  isSaving: boolean;
  onClick: () => void;
}>): ReactElement {
  return (
    <Button
      type="button"
      variant={isOpen ? "outline" : undefined}
      size={isOpen ? "icon-lg" : "icon"}
      aria-label={isOpen ? "Apply media crop" : "Crop media"}
      aria-pressed={isOpen}
      disabled={isSaving}
      data-bento-item-drag-cancel="true"
      className={cn(
        "pointer-events-auto inline-flex shrink-0 items-center justify-center rounded-full",
        isOpen
          ? "size-9 bg-brand-green! text-white! shadow-large! transition-[opacity,transform,scale,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-brand-green! hover:text-white! focus-visible:scale-100 xl:size-10!"
          : "size-8 bg-item-action text-background transition-colors hover:bg-item-action/90 focus-visible:outline-2 focus-visible:outline-ring",
      )}
      onClick={onClick}
    >
      <Crop
        aria-hidden="true"
        className={isOpen ? "size-5" : undefined}
      />
    </Button>
  );
}

export function MediaFrame({
  item,
  mode,
  src,
  isEditing,
  children,
  onCommand,
  onError,
}: MediaFrameProps): ReactElement {
  const [isCropOpen, setIsCropOpen] = useState(false);
  const [sourceSize, setSourceSize] = useState<ImageDimensions>({
    width: 0,
    height: 0,
  });
  const canEditCrop =
    isEditing && onCommand !== undefined && mode !== "responsive";
  const onApplyCrop = (crop: ImageCrop): Promise<void> => {
    if (mode === "responsive" || onCommand === undefined)
      return Promise.resolve();

    onCommand({
      type: "update-style",
      id: item.id,
      itemType: "media",
      style: {
        ...item.style,
        crop: { ...item.style.crop, [mode]: crop },
      },
    });
    return Promise.resolve();
  };

  return (
    <div
      className={cn(
        "image-outline surface-line relative h-full min-h-20 bg-secondary",
        isCropOpen ? "overflow-visible" : "overflow-hidden",
      )}
      data-bento-media-crop-open={isCropOpen ? "true" : undefined}
    >
      <MediaSource
        item={item}
        mode={mode}
        src={src}
        isCropOpen={isCropOpen}
        onLoad={setSourceSize}
        onError={onError}
      />
      {canEditCrop ? (
        <ImageCropEditor
          src={src}
          crop={item.style.crop?.[mode] ?? null}
          sourceSize={sourceSize}
          isSaving={false}
          shape="rectangle"
          isVideo={item.data.mimeType.startsWith("video/")}
          actionSide="right"
          onApply={onApplyCrop}
          onError={(cause) => {
            toast.add({
              title: "Media crop failed",
              description:
                cause instanceof Error ? cause.message : "Please try again.",
              type: "error",
            });
          }}
          onOpenChange={setIsCropOpen}
          onRenderActionButton={(button) => (
            <div
              className={cn(
                "pointer-events-none absolute z-30",
                button.isOpen
                  ? "top-0 right-0 page-wide:top-2 page-wide:right-2"
                  : "top-4 right-4",
              )}
            >
              <MediaCropButton
                isOpen={button.isOpen}
                isSaving={button.isSaving}
                onClick={button.onClick}
              />
            </div>
          )}
        />
      ) : null}
      {children}
    </div>
  );
}
