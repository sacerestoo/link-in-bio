import type { ReactElement } from "react";
import { getCropStyle, type ImageCrop } from "@grabbin/domain/image-crop";
import { cn } from "../lib/utils";

export type ImageCropShape = "circle" | "rectangle";

export function ImageCropPreview({
  src,
  crop,
  shape,
  isVideo,
}: Readonly<{
  src: string;
  crop: ImageCrop;
  shape: ImageCropShape;
  isVideo: boolean;
}>): ReactElement {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "image-outline absolute overflow-hidden shadow-2xl",
        shape === "circle"
          ? "rounded-3xl"
          : "rounded-(--bento-compact-radius) page-wide:rounded-(--bento-wide-radius)",
      )}
      style={getCropStyle(crop)}
    >
      {isVideo ? (
        <video
          autoPlay
          className="size-full object-cover"
          loop
          muted
          playsInline
          src={src}
        />
      ) : (
        <div
          className="size-full bg-cover bg-center"
          style={{ backgroundImage: `url(${JSON.stringify(src)})` }}
        />
      )}
      <span
        className={cn(
          "pointer-events-none absolute",
          shape === "circle"
            ? "rounded-full"
            : "rounded-(--bento-compact-radius) page-wide:rounded-(--bento-wide-radius)",
        )}
        style={{
          left: `${crop.x}%`,
          top: `${crop.y}%`,
          width: `${crop.width}%`,
          height: `${crop.height}%`,
          boxShadow: "0 0 0 9999px rgb(255 255 255 / 0.35)",
        }}
      />
    </div>
  );
}
