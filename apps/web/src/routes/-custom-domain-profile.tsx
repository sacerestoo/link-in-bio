import type { PageResponse } from "@foundly/domain/page";
import { BentoGridView } from "@/features/bento/ui/bento-grid-view";
import { useLayoutMode } from "@/features/page/layout-mode";
import { selectPageFields } from "@/features/page/queries";
import { ProfileFields } from "@/features/page/ui/profile-fields";
import ProfileFooter from "@/features/page/ui/profile-footer";
import { ProfileImageView } from "@/features/page/ui/profile-image-view";
import {
  ProfilePageLayout,
  PublicProfileGrid,
} from "@/features/page/ui/profile-page-layout";
import { ProfilePanel } from "@/features/page/ui/profile-panel";

export default function CustomDomainProfile({
  profile,
}: Readonly<{ profile: PageResponse }>) {
  const page = selectPageFields(profile);
  const layout = useLayoutMode();
  const mode = layout === "preview" ? "wide" : layout;
  const homeHref = "https://foundly.cc/";
  return (
    <ProfilePageLayout
      footer={
        <ProfileFooter
          handle={page.handle}
          imageSrc={page.imageSrc}
          hasSession={false}
          isOwner={false}
          homeHref={homeHref}
        />
      }
    >
      <ProfilePanel>
        <ProfileImageView
          imageSrc={page.imageSrc}
          hasImage={page.hasImage}
          crop={page.imageCrop}
        />
        <ProfileFields
          name={page.name}
          bio={page.bio}
          readOnly
        />
      </ProfilePanel>
      <PublicProfileGrid
        isModeResolved={mode !== null}
        homeHref={homeHref}
      >
        <BentoGridView
          items={page.bento}
          mode={mode ?? "compact"}
        />
      </PublicProfileGrid>
    </ProfilePageLayout>
  );
}
