import type { ReactNode } from "react";
import { cn } from "@foundly/ui/lib/utils";
import CreateYoursLink from "./create-yours-link";

export function ProfilePageLayout({
  children,
  footer,
  isPreview = false,
}: Readonly<{ children: ReactNode; footer: ReactNode; isPreview?: boolean }>) {
  return (
    <div
      className={cn(
        "isolate flex min-h-svh w-full flex-col items-center page-wide:pb-17.5",
        isPreview ? "bg-muted page-wide:pb-0" : undefined,
      )}
    >
      <div
        data-preview={isPreview ? "" : undefined}
        className={cn(
          "flex w-full flex-1 flex-col items-center justify-around page-wide:flex-row page-wide:items-stretch page-wide:overflow-visible",
          isPreview
            ? "mt-18 mb-32 no-scrollbar h-[calc(100svh-12.5rem)] max-w-115 flex-none overflow-x-clip overflow-y-auto rounded-[3.3rem] bg-background shadow-large has-data-[image-crop-open=true]:overflow-y-hidden"
            : undefined,
        )}
      >
        {children}
      </div>
      {footer}
    </div>
  );
}

export function PublicProfileGrid({
  children,
  isModeResolved,
  homeHref,
}: Readonly<{
  children: ReactNode;
  isModeResolved: boolean;
  homeHref?: string;
}>) {
  return (
    <>
      <div
        aria-hidden={!isModeResolved}
        data-mode-pending={isModeResolved ? undefined : true}
        className={cn(
          "flex w-full flex-1 flex-col page-wide:w-max page-wide:min-w-4xl page-wide:flex-none",
          isModeResolved ? undefined : "invisible",
        )}
      >
        {children}
      </div>
      <aside className="fixed bottom-8 left-1/2 z-40 w-max -translate-x-1/2 page-wide:bottom-8 page-wide:hidden">
        <CreateYoursLink href={homeHref} />
      </aside>
    </>
  );
}
