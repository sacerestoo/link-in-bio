import { BentoEditor } from "@/features/bento/ui/bento-editor";
import { usePageAutosave } from "@/features/page/hooks/use-page-autosave";
import {
  getProfileImageUrl,
  type ProfilePageData,
} from "@/features/page/queries";
import { Profile } from "@/features/page/ui/profile";
import { ProfileFields } from "@/features/page/ui/profile-fields";
import { WIDE_LAYOUT_BASE_WIDTH_REM } from "@grabbin/domain/bento-layout";
import { Fragment, useSyncExternalStore, type ReactElement } from "react";

const wideQuery = `(min-width: ${WIDE_LAYOUT_BASE_WIDTH_REM}rem)`;

function subscribeToWideLayout(onChange: () => void): () => void {
  const query = window.matchMedia(wideQuery);
  query.addEventListener("change", onChange);
  return () => {
    query.removeEventListener("change", onChange);
  };
}

function isWideLayout(): boolean {
  return window.matchMedia(wideQuery).matches;
}

function serverWideLayout(): boolean {
  return false;
}

export function PageOwnerEditor({
  page,
  mapboxAccessToken,
}: Readonly<{
  page: ProfilePageData;
  mapboxAccessToken?: string;
}>): ReactElement {
  const draft = usePageAutosave(page.handle, page);
  const isWide = useSyncExternalStore(
    subscribeToWideLayout,
    isWideLayout,
    serverWideLayout,
  );

  return (
    <Fragment>
      <Profile
        handle={page.handle}
        nameBio={
          <ProfileFields
            name={draft.name}
            bio={draft.bio}
            readOnly={false}
            onNameChange={draft.setName}
            onBioChange={draft.setBio}
          />
        }
      />
      <BentoEditor
        items={draft.bento}
        mode={isWide ? "wide" : "compact"}
        mapboxAccessToken={mapboxAccessToken}
        onItemsChange={draft.setBento}
        onResolveMediaUrl={getProfileImageUrl}
        onRegisterBentoMediaUpload={draft.registerBentoMediaUpload}
      />
    </Fragment>
  );
}
