import type { BentoItem } from "@grabbin/domain/bento";
import type { ReactElement } from "react";
import { isScrapperMetadataResponse } from "@grabbin/contracts/metadata";
import { cn } from "@grabbin/ui/lib/utils";
import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import Link2 from "lucide-react/icons/link-2";
import { GenericProviderRenderer } from "./generic";

type LinkItem = Extract<
  BentoItem,
  { type: "link" | "rss" | "spotify" | "tweet" }
>;

type LinkContentProps = Readonly<{
  item: LinkItem;
  isEditing: boolean;
}>;

function LinkFallback({
  item,
  isEditing,
}: Readonly<{ item: LinkItem; isEditing: boolean }>): ReactElement {
  const hostname = new URL(item.data.url).hostname;
  return (
    <div
      className={cn(
        "flex h-full min-h-24 min-w-0 items-center gap-3 bg-secondary p-4",
        isEditing
          ? "bento-item-drag-handle cursor-grab active:cursor-grabbing"
          : undefined,
      )}
    >
      <Link2
        aria-hidden="true"
        className="size-5 shrink-0 text-muted-foreground"
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium wrap-break-word">
          {item.data.metadata !== undefined &&
          typeof item.data.metadata.title === "string"
            ? item.data.metadata.title
            : hostname}
        </p>
        <p className="mt-1 text-sm leading-relaxed break-all text-muted-foreground">
          {hostname}
        </p>
      </div>
    </div>
  );
}

export function LinkContent({
  item,
  isEditing,
}: LinkContentProps): ReactElement {
  const metadata = isScrapperMetadataResponse(item.data.metadata)
    ? item.data.metadata
    : undefined;
  const content =
    metadata === undefined ? (
      <LinkFallback
        item={item}
        isEditing={isEditing}
      />
    ) : (
      <div
        className={cn(
          "flex h-full min-h-24 min-w-0 flex-col justify-between gap-3 bg-secondary p-4",
          isEditing
            ? "bento-item-drag-handle cursor-grab active:cursor-grabbing"
            : undefined,
        )}
      >
        <GenericProviderRenderer metadata={metadata} />
        {isEditing ? null : (
          <ArrowUpRight
            aria-hidden="true"
            className="ms-auto size-4 shrink-0 text-muted-foreground"
          />
        )}
      </div>
    );

  return isEditing ? (
    content
  ) : (
    <a
      className="block h-full rounded-[inherit] focus-visible:outline-2 focus-visible:outline-ring"
      href={item.data.url}
      rel="noreferrer"
      target="_blank"
    >
      {content}
    </a>
  );
}
