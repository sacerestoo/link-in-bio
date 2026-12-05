import { PermissionGate } from "@foundly/ui/components/permission-gate";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@foundly/ui/components/tooltip";
import { Link } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { MyPageLink } from "./my-page-link";
import { ProfileActions } from "./profile-actions";
import { ShareProfileDrawer } from "./share-profile-drawer";

const ProfileSaveIndicator = lazy(() => import("./saving-indicator"));

interface ProfileFooterProps {
  hasSession: boolean;
  isOwner: boolean;
}

export default function ProfileFooter({
  hasSession,
  isOwner,
}: ProfileFooterProps) {
  return (
    <aside className="w-full shrink-0 bg-secondary page-wide:fixed page-wide:inset-x-0 page-wide:bottom-8 page-wide:z-100005 page-wide:bg-transparent">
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
        </TooltipProvider>
        <Link
          to="/"
          className="px-2 text-sm font-medium text-muted-foreground hover:text-primary"
          preload={false}
        >
          Home
        </Link>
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
}
