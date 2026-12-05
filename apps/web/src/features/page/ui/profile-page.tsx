import type { ReactElement } from "react";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import CreateYoursLink from "./create-yours-link";
import { PageCreatedConfetti } from "./page-created-confetti";
import { Profile } from "./profile";
import ProfileFooter from "./profile-footer";

interface ProfilePageProps {
  handle: string;
  hasPageCreatedEvent: boolean;
  hasSessionCookie: boolean;
  isOwner: boolean;
}

export function ProfilePage({
  handle,
  hasPageCreatedEvent,
  hasSessionCookie,
  isOwner,
}: ProfilePageProps): ReactElement {
  return (
    <div className="flex min-h-svh flex-col">
      <Profile handle={handle} />
      <div
        aria-hidden="true"
        className="min-h-0 flex-1 page-wide:hidden"
      />
      <ProfileFooter
        hasSession={hasSessionCookie}
        isOwner={isOwner}
      />
      <aside className="fixed bottom-18 left-1/2 z-40 w-max -translate-x-1/2 page-wide:hidden">
        <PermissionGate
          allowed={!isOwner}
          whenAllowed={<CreateYoursLink />}
        />
      </aside>
      <PermissionGate
        allowed={hasPageCreatedEvent}
        whenAllowed={<PageCreatedConfetti />}
      />
    </div>
  );
}
