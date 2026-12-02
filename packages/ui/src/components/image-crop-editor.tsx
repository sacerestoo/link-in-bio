"use client";

import {
  type ImageCrop,
  type ImageDimensions,
} from "@grabbin/domain/image-crop";
import Crop from "lucide-react/icons/crop";
import X from "lucide-react/icons/x";
import { useRef, type PointerEventHandler, type ReactElement } from "react";
import { useImageCropEditor } from "../hooks/use-image-crop-editor";
import { cn } from "../lib/utils";
import { Button } from "./button";
import {
  ImageCropPreview,
  type ImageCropShape as CropShape,
} from "./image-crop-preview";

type ImageCropEditorProps = Readonly<{
  src: string | undefined;
  crop: ImageCrop | null;
  sourceSize: ImageDimensions;
  isSaving: boolean;
  onApply: (crop: ImageCrop) => Promise<void>;
  onError: (cause: unknown) => void;
  onOpenChange?: (isOpen: boolean) => void;
  shape?: CropShape;
  isVideo?: boolean;
  actionSide?: "left" | "right";
  onRenderActionButton?: (props: CropActionButtonProps) => ReactElement;
}>;

type CropSurfaceProps = Readonly<{
  src: string;
  crop: ImageCrop;
  shape: CropShape;
  isVideo: boolean;
  isSaving: boolean;
  onPointerDown: PointerEventHandler<HTMLButtonElement>;
  onPointerMove: PointerEventHandler<HTMLButtonElement>;
  onPointerEnd: PointerEventHandler<HTMLButtonElement>;
}>;

type CropButtonProps = Readonly<{
  isOpen: boolean;
  controlSize: number;
  side: "left" | "right";
  onClick: () => void;
}>;

type CropCancelButtonProps = Readonly<{
  side: "left" | "right";
  onClick: () => void;
}>;

type CropActionButtonProps = Readonly<{
  isOpen: boolean;
  isSaving: boolean;
  onClick: () => void;
}>;

type CropEditorState = ReturnType<typeof useImageCropEditor>;

const hasDimensions = ({ width, height }: ImageDimensions) =>
  width > 0 && height > 0;

const getControlSize = ({ width, height }: ImageDimensions) =>
  Math.max(32, Math.min(40, Math.round(Math.min(width, height) * 0.25)));

function CropSurface({
  src,
  crop,
  shape,
  isVideo,
  isSaving,
  onPointerDown,
  onPointerMove,
  onPointerEnd,
}: CropSurfaceProps): ReactElement {
  return (
    <Button
      type="button"
      static
      variant="ghost"
      size="icon"
      aria-label="Move image crop"
      aria-busy={isSaving}
      data-bento-item-drag-cancel="true"
      className={cn(
        "pointer-events-auto absolute inset-0 z-20 flex size-full cursor-move! touch-none items-center justify-center overflow-visible bg-transparent text-sm font-medium text-muted-foreground",
        shape === "circle"
          ? "rounded-full"
          : "rounded-(--bento-compact-radius) page-wide:rounded-(--bento-wide-radius)",
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      disabled={isSaving}
    >
      <ImageCropPreview
        src={src}
        crop={crop}
        shape={shape}
        isVideo={isVideo}
      />
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 z-20 border-[3px] border-black",
          shape === "circle"
            ? "rounded-full"
            : "rounded-(--bento-compact-radius) page-wide:rounded-(--bento-wide-radius)",
        )}
      />
    </Button>
  );
}

function CropButton({
  isOpen,
  controlSize,
  side,
  onClick,
}: CropButtonProps): ReactElement {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      aria-label={isOpen ? "Apply image crop" : "Crop image"}
      data-bento-item-drag-cancel="true"
      onClick={onClick}
      className={cn(
        "pointer-events-auto absolute top-0 z-30 inline-flex size-9! items-center justify-center rounded-full opacity-0 shadow-large! transition-[opacity,transform,scale,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/image:scale-100 group-hover/image:opacity-100 hover:bg-secondary! focus-visible:scale-100 focus-visible:opacity-100 page-wide:top-2 xl:size-10! [@media(hover:none)]:opacity-100",
        side === "left"
          ? "left-0 page-wide:left-2"
          : "right-0 page-wide:right-2",
        isOpen
          ? "cursor-pointer! bg-brand-green text-white! opacity-100 hover:bg-brand-green!"
          : "",
      )}
      style={{ width: controlSize, height: controlSize }}
    >
      <Crop
        aria-hidden="true"
        className="size-5"
      />
    </Button>
  );
}

function CropCancelButton({
  side,
  onClick,
}: CropCancelButtonProps): ReactElement {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      aria-label="Cancel image crop"
      data-bento-item-drag-cancel="true"
      onClick={onClick}
      className={cn(
        "pointer-events-auto absolute top-0 z-30 inline-flex size-9 items-center justify-center rounded-full opacity-100 shadow-large! transition-[opacity,transform,scale,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/image:scale-100 hover:bg-secondary! focus-visible:scale-100 page-wide:top-2 xl:size-10",
        side === "left"
          ? "left-0 page-wide:left-2"
          : "right-0 page-wide:right-2",
      )}
    >
      <X
        aria-hidden="true"
        className="size-5"
      />
    </Button>
  );
}

function CropEditorContents({
  src,
  sourceSize,
  isSaving,
  editor,
  shape,
  isVideo,
  actionSide,
  onRenderActionButton,
}: Readonly<{
  src: string | undefined;
  sourceSize: ImageDimensions;
  isSaving: boolean;
  editor: CropEditorState;
  shape: CropShape;
  isVideo: boolean;
  actionSide: "left" | "right";
  onRenderActionButton?: (props: CropActionButtonProps) => ReactElement;
}>): ReactElement {
  const canCrop =
    src !== undefined &&
    src.length > 0 &&
    hasDimensions(sourceSize) &&
    hasDimensions(editor.frameSize);
  const controlSize = getControlSize(editor.frameSize);
  const handleCropClick = () => {
    if (editor.isOpen) void editor.applyCrop();
    else editor.openCrop();
  };

  return (
    <>
      {canCrop && editor.isOpen && src !== undefined ? (
        <CropSurface
          src={src}
          crop={editor.renderedCrop}
          shape={shape}
          isVideo={isVideo}
          isSaving={isSaving}
          onPointerDown={editor.handlePointerDown}
          onPointerMove={editor.handlePointerMove}
          onPointerEnd={editor.handlePointerEnd}
        />
      ) : null}
      {canCrop && !isSaving ? (
        <>
          {onRenderActionButton?.({
            isOpen: editor.isOpen,
            isSaving,
            onClick: handleCropClick,
          }) ?? (
            <CropButton
              isOpen={editor.isOpen}
              controlSize={controlSize}
              side={actionSide}
              onClick={handleCropClick}
            />
          )}
          {editor.isOpen ? (
            <CropCancelButton
              side={actionSide === "left" ? "right" : "left"}
              onClick={editor.cancelCrop}
            />
          ) : null}
        </>
      ) : null}
    </>
  );
}

export function ImageCropEditor({
  src,
  crop,
  sourceSize,
  isSaving,
  onApply,
  onError,
  onOpenChange,
  shape = "circle",
  isVideo = false,
  actionSide = "left",
  onRenderActionButton,
}: ImageCropEditorProps): ReactElement {
  const editorRef = useRef<HTMLDivElement>(null);
  const editor = useImageCropEditor({
    editorRef,
    src,
    crop,
    sourceSize,
    onApply,
    onError,
    onOpenChange,
  });

  return (
    <div
      ref={editorRef}
      className={cn(
        `pointer-events-none absolute inset-0`,
        editor.isOpen ? "z-10000" : "",
      )}
    >
      <CropEditorContents
        src={src}
        sourceSize={sourceSize}
        isSaving={isSaving}
        editor={editor}
        shape={shape}
        isVideo={isVideo}
        actionSide={actionSide}
        onRenderActionButton={onRenderActionButton}
      />
    </div>
  );
}
