"use client";

import type { ReactElement } from "react";
import { getCropStyle } from "@foundly/domain/image-crop";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@foundly/ui/components/avatar";
import { Button } from "@foundly/ui/components/button";
import { Skeleton } from "@foundly/ui/components/skeleton";
import { Link } from "@tanstack/react-router";
import { useMyPage, type MyPageData } from "../queries";
import CreateYoursLink from "./create-yours-link";

function MyPageLinkButton({
  page,
}: Readonly<{ page: MyPageData }>): ReactElement {
  return (
    <Button
      nativeButton={false}
      variant="ghost"
      size="default"
      className="group h-9.5 px-2 text-sm page-wide:h-9.5 page-wide:gap-1.5 page-wide:rounded-lg page-wide:px-2 page-wide:text-sm"
      render={
        <Link
          to="/$handle"
          params={{ handle: page.handle }}
          preload={false}
        />
      }
    >
      <span className="flex flex-row items-center gap-2">
        <div className="relative size-5 shrink-0">
          <Avatar
            size="xs"
            outline={false}
            className="size-full overflow-hidden"
          >
            <AvatarImage
              src={page.imageSrc}
              alt="avatar"
              style={
                page.imageCrop === null
                  ? undefined
                  : getCropStyle(page.imageCrop)
              }
            />
            <AvatarFallback className="bg-muted" />
          </Avatar>
          <span
            aria-hidden="true"
            className="image-outline pointer-events-none absolute inset-0 z-10 rounded-full"
          />
        </div>
        <span className="text-muted-foreground group-hover:text-primary">
          My page
        </span>
      </span>
    </Button>
  );
}

export function MyPageLink({
  hasSessionCookie,
  createYoursHref,
}: Readonly<{
  hasSessionCookie: boolean;
  createYoursHref?: string;
}>): ReactElement | null {
  const { data: page, isPending } = useMyPage({
    enabled: hasSessionCookie,
  });

  const createYoursLink = (
    <div className="hidden page-wide:block">
      <CreateYoursLink
        href={createYoursHref}
        size="lg"
        variant="outline"
        className="rounded-lg px-4"
      />
    </div>
  );

  if (page !== undefined && page !== null)
    return <MyPageLinkButton page={page} />;

  if (page === null || !hasSessionCookie) return createYoursLink;

  if (isPending) return <Skeleton className="h-9 w-26 page-wide:rounded-lg" />;

  return null;
}
