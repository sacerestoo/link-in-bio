import { getCropStyle } from "@grabbin/domain/image-crop";
import { PermissionGate } from "@grabbin/ui/components/permission-gate";
import { cn } from "@grabbin/ui/lib/utils";
import { useCallback, type ReactElement, type ReactNode } from "react";
import type { ProfilePageData } from "../queries";

type ProfileImageViewProps = Readonly<
  Pick<ProfilePageData, "imageSrc" | "hasImage"> & {
    crop: ProfilePageData["imageCrop"];
    isCropEditorOpen?: boolean;
    onLoad?: (image: HTMLImageElement) => void;
    editorControls?: ReactNode;
  }
>;

export function ProfileImageView({
  imageSrc,
  hasImage,
  crop,
  isCropEditorOpen = false,
  onLoad,
  editorControls,
}: ProfileImageViewProps): ReactElement {
  const setImageRef = useCallback(
    (image: HTMLImageElement | null) => {
      if (image !== null && image.complete && image.naturalWidth > 0) {
        onLoad?.(image);
      }
    },
    [onLoad],
  );

  return (
    <div
      className={cn(
        "group/image relative isolate size-28 self-start transition-[transform,scale] duration-200 ease-in-out has-[.profile-image-change-button:active]:scale-[0.97] page-wide:size-46",
        isCropEditorOpen ? "z-50" : "",
      )}
    >
      <div
        className={cn(
          "image-outline absolute inset-0 overflow-hidden rounded-full bg-brand-light-gray text-sm font-medium text-muted-foreground",
        )}
      >
        <PermissionGate
          allowed={hasImage}
          whenAllowed={
            <div
              className={crop ? "absolute" : "absolute inset-0"}
              style={crop ? getCropStyle(crop) : undefined}
            >
              <img
                ref={setImageRef}
                src={imageSrc ?? ""}
                alt=""
                loading="eager"
                fetchPriority="high"
                className="image-outline size-full rounded-full object-cover"
                onLoad={(event) => onLoad?.(event.currentTarget)}
              />
            </div>
          }
        />
      </div>

      {editorControls}
    </div>
  );
}
