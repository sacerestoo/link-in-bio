import type {
  IconName,
  LinkAction,
  Media,
  MediaKind,
  MediaOf,
} from "@foundly/contracts/link-view";
import type { Handle } from "@foundly/domain/page";
import type { ReactElement, ReactNode } from "react";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import { cn } from "@foundly/ui/lib/utils";
import Heart from "lucide-react/icons/heart";
import Triangle from "lucide-react/icons/triangle";
import type { BentoCommand } from "../../commands";
import type { BentoLinkItem } from "./commands";
import { usePreviewLinkImage } from "../../hooks/use-preview-link-image";
import { useUploadLinkPreviewImage } from "../../hooks/use-upload-link-preview-image";
import { ImageControls } from "./image-controls";

type MediaContext = Readonly<{
  item: BentoLinkItem;
  isEditing: boolean;
  imageLocked: boolean;
  handle?: Handle;
  onCommand?: (command: BentoCommand) => void;
  className?: string;
}>;

type ImagesMediaProps = Readonly<{ media: MediaOf<"images"> }> & MediaContext;
type GraphMediaProps = Readonly<{ media: MediaOf<"graph"> }> & MediaContext;

function LinkImageCell({
  url,
}: Readonly<{ url: string | null }>): ReactElement {
  const { src, onError } = usePreviewLinkImage(url);

  if (src === undefined) {
    return (
      <div
        aria-hidden="true"
        className="image-outline size-full rounded-md bg-black/2.5!"
      />
    );
  }

  return (
    <img
      alt=""
      className="image-outline size-full rounded-md object-cover"
      loading="lazy"
      onError={() => {
        onError(src);
      }}
      referrerPolicy="no-referrer"
      src={src}
    />
  );
}

// Grids show the first provider images; four fill the 2x2 frame.
const GRID_IMAGE_LIMIT = 4;

function ImagesMedia({
  media: { urls, isGrid },
  item,
  isEditing,
  imageLocked,
  handle,
  onCommand,
  className,
}: ImagesMediaProps): ReactElement {
  const { isUploading, onCancelUpload, onSelectFile, previewUrl } =
    useUploadLinkPreviewImage({ handle, item, onCommand });
  const imageUrl = item.data.metadata?.image_url ?? null;
  // A single image is the owner's editable image. The item metadata keeps it
  // even when the rest is not a valid Scrapper response.
  const displayUrls = isGrid
    ? urls.slice(0, GRID_IMAGE_LIMIT)
    : [previewUrl ?? urls[0] ?? imageUrl];

  return (
    <div
      className={cn(
        "group/link-image relative min-h-0 min-w-0 overflow-hidden",
        className,
      )}
    >
      <div
        className={cn(
          "grid size-full auto-rows-fr gap-0.5",
          isGrid ? "grid-cols-2" : "grid-cols-1",
        )}
      >
        {displayUrls.map((url) => (
          <LinkImageCell
            key={url}
            url={url}
          />
        ))}
      </div>
      <PermissionGate
        allowed={
          isEditing &&
          !imageLocked &&
          handle !== undefined &&
          onCommand !== undefined
        }
        whenAllowed={
          <ImageControls
            item={item}
            imageUrl={imageUrl}
            isUploading={isUploading}
            onCancelUpload={onCancelUpload}
            onCommand={onCommand}
            onSelectFile={onSelectFile}
          />
        }
        whenDenied={null}
      />
    </div>
  );
}

function GraphMedia({
  media: { graph },
  className,
}: GraphMediaProps): ReactElement {
  return (
    <div
      role="img"
      aria-label={`${graph.total_contributions} contributions`}
      className={cn(
        "image-outline relative min-h-0 min-w-0 overflow-hidden rounded-lg bg-black/2.5 p-2",
        className,
      )}
    >
      <div className="grid size-full grid-flow-col grid-rows-7 gap-px">
        {graph.weeks.flatMap((week, weekIndex) =>
          week.days.map((day) => (
            <div
              key={`${weekIndex}-${day.weekday}`}
              className="min-h-0 min-w-0 rounded-[1px]"
              style={{ backgroundColor: day.color }}
            />
          )),
        )}
      </div>
    </div>
  );
}

type MediaRenderer<Kind extends MediaKind> = (
  props: Readonly<{ media: MediaOf<Kind> }> & MediaContext,
) => ReactElement;
type MediaRenderers = { [Kind in MediaKind]: MediaRenderer<Kind> };

const MEDIA_RENDERERS: MediaRenderers = {
  images: ImagesMedia,
  graph: GraphMedia,
};

const renderMedia = <Kind extends MediaKind>(
  media: MediaOf<Kind>,
  context: MediaContext,
): ReactElement => {
  const Render: MediaRenderer<Kind> = MEDIA_RENDERERS[media.kind];
  return (
    <Render
      media={media}
      {...context}
    />
  );
};

export const MediaSlot = ({
  media,
  ...context
}: Readonly<{ media?: Media }> & MediaContext): ReactElement | null => {
  if (!media) return null;
  return renderMedia(media, context);
};

const ICONS = {
  none: () => null,
  upvote: () => (
    <Triangle
      aria-hidden="true"
      className="size-2.5 fill-current"
    />
  ),
  like: () => (
    <Heart
      aria-hidden="true"
      className="size-2.5 fill-current"
    />
  ),
} satisfies Record<IconName, () => ReactNode>;

export function ActionSlot({
  action,
}: Readonly<{ action?: LinkAction }>): ReactElement | null {
  if (!action) return null;
  const Icon = ICONS[action.icon];

  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium",
        action.outline && "image-outline",
      )}
      style={{ backgroundColor: action.bg, color: action.text }}
    >
      <Icon />
      <span>{action.label}</span>
      <span
        className="empty:hidden"
        style={{
          color: `color-mix(in srgb, ${action.text} 65%, ${action.bg})`,
        }}
      >
        {action.detail}
      </span>
    </span>
  );
}
