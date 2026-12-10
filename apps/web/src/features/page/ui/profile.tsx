import type { ReactElement } from "react";
import type { ProfilePageData } from "../queries";
import { ProfileImage } from "./profile-image";
import { ProfileNameBio } from "./profile-name-bio";
import { ProfilePanel } from "./profile-panel";

export function Profile({
  handle,
}: Readonly<Pick<ProfilePageData, "handle">>): ReactElement {
  return (
    <ProfilePanel>
      <ProfileImage handle={handle} />
      <ProfileNameBio handle={handle} />
    </ProfilePanel>
  );
}
