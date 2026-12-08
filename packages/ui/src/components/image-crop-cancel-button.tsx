import type { ReactElement } from "react";
import X from "lucide-react/icons/x";
import { cn } from "../lib/utils";
import { Button } from "./button";

type CropCancelButtonProps = Readonly<{
  side: "left" | "right";
  isWideInset: boolean;
  onClick: () => void;
}>;

export function CropCancelButton({
  side,
  isWideInset,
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
        isWideInset
          ? side === "left"
            ? "top-2 left-2"
            : "top-2 right-2"
          : undefined,
      )}
    >
      <X
        aria-hidden="true"
        className="size-5"
      />
    </Button>
  );
}
