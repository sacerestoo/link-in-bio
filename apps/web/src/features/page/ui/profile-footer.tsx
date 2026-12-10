import { Button } from "@foundly/ui/components/button";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@foundly/ui/components/tooltip";
import { Link } from "@tanstack/react-router";
import House from "lucide-react/icons/house";
import Laptop from "lucide-react/icons/laptop";
import Smartphone from "lucide-react/icons/smartphone";
import { lazy, Suspense } from "react";
import { createPortal } from "react-dom";
import { togglePreview, useLayoutMode } from "../layout-mode";
import { CustomDomainDrawer } from "./custom-domain-drawer";
import { MyPageLink } from "./my-page-link";
import { ProfileActions } from "./profile-actions";
import { ShareProfileDrawer } from "./share-profile-drawer";

const ProfileSaveIndicator = lazy(() => import("./saving-indicator"));

interface ProfileFooterProps {
  handle: string;
  imageSrc: string | undefined;
  homeHref?: string;
  hasSession: boolean;
  isOwner: boolean;
}

export default function ProfileFooter({
  handle,
  imageSrc,
  homeHref,
  hasSession,
  isOwner,
}: ProfileFooterProps) {
  const layout = useLayoutMode();
  const isPreview = layout === "preview";

  const footer = (
    <aside className="w-full shrink-0 bg-secondary py-16 page-wide:fixed page-wide:inset-x-0 page-wide:bottom-8 page-wide:z-10 page-wide:bg-transparent page-wide:py-0">
      <div className="mx-auto flex h-17 w-full max-w-107 shrink-0 items-center justify-center gap-1 p-6 page-wide:h-9.5 page-wide:max-w-none page-wide:justify-start page-wide:p-0 page-wide:px-8">
        <TooltipProvider delay={0}>
          <PermissionGate
            allowed={isOwner}
            whenAllowed={
              <Tooltip>
                <TooltipTrigger render={<div className="flex items-center" />}>
                  <ProfileActions />
                </TooltipTrigger>
                <TooltipContent className="rounded-full bg-white text-foreground shadow-default">
                  Settings
                </TooltipContent>
              </Tooltip>
            }
            whenDenied={
              <MyPageLink
                hasSessionCookie={hasSession}
                createYoursHref={homeHref}
              />
            }
          />
          <Tooltip>
            <TooltipTrigger render={<div className="flex items-center" />}>
              <ShareProfileDrawer imageSrc={imageSrc} />
            </TooltipTrigger>
            <TooltipContent className="rounded-full bg-white text-foreground shadow-default">
              Share
            </TooltipContent>
          </Tooltip>
          <PermissionGate
            allowed={isOwner}
            whenAllowed={
              <Tooltip>
                <TooltipTrigger render={<div className="flex items-center" />}>
                  <CustomDomainDrawer handle={handle} />
                </TooltipTrigger>
                <TooltipContent className="rounded-full bg-white text-foreground shadow-default">
                  Connect domain
                </TooltipContent>
              </Tooltip>
            }
          />
          <PermissionGate
            allowed={isOwner}
            whenAllowed={<ProfilePreviewButton isPreview={isPreview} />}
          />
          <ProfileHomeButton href={homeHref} />
        </TooltipProvider>

        <PermissionGate
          allowed={isOwner}
          whenAllowed={
            <Suspense fallback={null}>
              <ProfileSaveIndicator />
            </Suspense>
          }
        />
      </div>
    </aside>
  );
  return layout === "wide" || isPreview
    ? createPortal(footer, document.body)
    : footer;
}

function ProfilePreviewButton({ isPreview }: Readonly<{ isPreview: boolean }>) {
  const toggleLabel = isPreview ? "Laptop preview" : "Mobile preview";
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size={"icon-lg"}
            variant={"ghost"}
            className="hidden rounded-full text-muted-foreground page-wide:inline-flex"
            aria-label={toggleLabel}
            aria-pressed={isPreview}
            onClick={togglePreview}
          />
        }
      >
        <PermissionGate
          allowed={isPreview}
          whenAllowed={<Laptop />}
          whenDenied={<Smartphone />}
        />
      </TooltipTrigger>
      <TooltipContent className="rounded-full bg-white text-foreground shadow-default">
        {toggleLabel}
      </TooltipContent>
    </Tooltip>
  );
}

function ProfileHomeButton({ href }: Readonly<{ href?: string }>) {
  let home = (
    <Link
      to="/"
      preload={false}
    >
      <House />
    </Link>
  );
  if (href !== undefined)
    home = (
      <a href={href}>
        <House />
      </a>
    );
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size={"icon-lg"}
            variant={"ghost"}
            className="rounded-full text-muted-foreground"
          />
        }
      >
        {home}
      </TooltipTrigger>
      <TooltipContent className="rounded-full bg-white text-foreground shadow-default">
        Home
      </TooltipContent>
    </Tooltip>
  );
}
