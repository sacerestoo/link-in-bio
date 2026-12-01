import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoLayoutMode } from "@grabbin/domain/bento-layout";
import { BENTO_MEDIA_FIT_MODES } from "@grabbin/domain/bento-media";
import type { BentoCommand } from "../../commands";
import {
  BentoOptionDraftField,
  BentoOptionSelect,
  BentoOptionTextarea,
  getBentoItemValidationError,
} from "../shared/options";
import { MediaCropOptions } from "./crop-options";

type MediaItem = Extract<BentoItem, { type: "media" }>;
export function MediaOptions({
  item,
  mode,
  onResolveMediaUrl,
  onCommand,
}: Readonly<{
  item: MediaItem;
  mode: BentoLayoutMode;
  onResolveMediaUrl: (objectKey: string) => string | undefined;
  onCommand: (command: BentoCommand) => void;
}>) {
  const commitUrl = (url: string | undefined) => {
    const data = { ...item.data, url };
    const error = getBentoItemValidationError({ ...item, data });
    if (error !== undefined) return "Use a valid HTTPS URL.";
    onCommand({ type: "update-data", id: item.id, itemType: "media", data });
    return null;
  };
  const mediaUrl = onResolveMediaUrl(item.data.objectKey);

  return (
    <div className="flex flex-col gap-4">
      <BentoOptionSelect
        id={`${item.id}-fit`}
        label="Image fit"
        value={item.style.fit ?? "cover"}
        options={BENTO_MEDIA_FIT_MODES.map((value) => ({
          value,
          label: value === "cover" ? "Fill frame" : "Fit whole image",
        }))}
        onValueChange={(fit) => {
          const fitMode = BENTO_MEDIA_FIT_MODES.find((value) => value === fit);
          if (fitMode === undefined) return;
          const style = {
            ...item.style,
            fit: fitMode,
          };
          onCommand({
            type: "update-style",
            id: item.id,
            itemType: "media",
            style,
          });
        }}
      />
      <BentoOptionTextarea
        id={`${item.id}-caption`}
        label="Caption"
        value={item.data.caption ?? ""}
        onValueChange={(caption) => {
          onCommand({
            type: "update-data",
            id: item.id,
            itemType: "media",
            data: {
              ...item.data,
              caption: caption.length > 0 ? caption : undefined,
            },
          });
        }}
      />
      <BentoOptionDraftField
        id={`${item.id}-url`}
        key={`${item.id}-url:${item.data.url ?? ""}`}
        label="Link URL"
        type="url"
        value={item.data.url}
        description="Use a full HTTPS address."
        onCommit={commitUrl}
      />
      <MediaCropOptions
        item={item}
        mode={mode}
        onCommand={onCommand}
      />
      {mediaUrl !== undefined && mediaUrl !== "" ? (
        <img
          alt=""
          className="max-h-40 w-full rounded-lg bg-secondary object-contain"
          loading="lazy"
          referrerPolicy="no-referrer"
          src={mediaUrl}
        />
      ) : null}
    </div>
  );
}
