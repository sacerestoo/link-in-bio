"use client";

import { Button } from "@grabbin/ui/components/button";
import { ImageCropEditor } from "@grabbin/ui/components/image-crop-editor";
import { PermissionGate } from "@grabbin/ui/components/permission-gate";
import { Trash } from "@grabbin/ui/components/trash";
import { cn } from "@grabbin/ui/lib/utils";
import CircleFadingArrowUp from "lucide-react/icons/circle-fading-arrow-up";
import { useRef, type ReactElement } from "react";
import type { ProfilePageData } from "../queries";
import { useProfileImageEditor } from "../hooks/use-profile-image-editor";
import { ProfileImageView } from "./profile-image-view";

export function ProfileImageEditor({
  page,
}: Readonly<{ page: ProfilePageData }>): ReactElement {
  const {
    view: { imageSrc, hasImage, crop, isCropEditorOpen, onImageLoad },
    controls,
    cropEditor,
  } = useProfileImageEditor(page);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <ProfileImageView
      imageSrc={imageSrc}
      hasImage={hasImage}
      crop={crop}
      isCropEditorOpen={isCropEditorOpen}
      onLoad={onImageLoad}
      editorControls={
        <div className="pointer-events-none absolute inset-0">
          <Button
            type="button"
            static
            variant="ghost"
            size="icon"
            aria-label="Change profile image"
            aria-busy={controls.isSaving}
            className={cn(
              "profile-image-change-button pointer-events-auto absolute inset-0 flex size-full items-center justify-center overflow-visible rounded-full bg-transparent text-sm font-medium text-muted-foreground",
              hasImage ? "hover:bg-black/20" : "",
            )}
            onClick={() => inputRef.current?.click()}
            disabled={controls.isImageChangeDisabled}
          >
            <PermissionGate
              allowed={!hasImage}
              whenAllowed={
                <CircleFadingArrowUp className="size-7 xl:size-10" />
              }
            />
          </Button>
          <PermissionGate
            allowed={controls.canRemoveImage}
            whenAllowed={
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                aria-label="Remove profile image"
                onClick={controls.onRemove}
                className="pointer-events-auto absolute top-0 right-0 z-30 inline-flex size-9 items-center justify-center rounded-full opacity-0 shadow-large transition-[opacity,transform,scale,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/image:scale-100 group-hover/image:opacity-100 hover:bg-secondary! focus-visible:scale-100 focus-visible:opacity-100 page-wide:top-2 page-wide:right-2 xl:size-10 [@media(hover:none)]:opacity-100"
              >
                <Trash
                  className="size-5"
                  aria-hidden="true"
                />
              </Button>
            }
          />
          <input
            ref={inputRef}
            id="page-profile-image"
            type="file"
            accept="image/gif,image/jpeg,image/png"
            aria-hidden="true"
            tabIndex={-1}
            className="pointer-events-auto sr-only"
            disabled={controls.isSaving}
            onChange={controls.onFileChange}
          />
          <ImageCropEditor
            src={hasImage ? imageSrc : undefined}
            crop={crop}
            sourceSize={controls.sourceImageDimensions}
            isSaving={controls.isSaving}
            onApply={cropEditor.onApply}
            onError={cropEditor.onError}
            onOpenChange={cropEditor.onOpenChange}
          />
        </div>
      }
    />
  );
}
