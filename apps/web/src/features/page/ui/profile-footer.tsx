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
  hasSession: boolean;
  isOwner: boolean;
}

export default function ProfileFooter({
  handle,
  hasSession,
  isOwner,
}: ProfileFooterProps) {
  const layout = useLayoutMode();
  const isPreview = layout === "preview";
  const toggleLabel = isPreview ? "Laptop preview" : "Mobile preview";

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
            whenDenied={<MyPageLink hasSessionCookie={hasSession} />}
          />
          <Tooltip>
            <TooltipTrigger render={<div className="flex items-center" />}>
              <ShareProfileDrawer />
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
            whenAllowed={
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
            }
          />
          <ProfileHomeButton />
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

function ProfileHomeButton() {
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
        <Link
          to="/"
          preload={false}
        >
          <House />
        </Link>
      </TooltipTrigger>
      <TooltipContent className="rounded-full bg-white text-foreground shadow-default">
        Home
      </TooltipContent>
    </Tooltip>
  );
}
