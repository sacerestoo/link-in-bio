"use client";

import type { ReactElement } from "react";
import { usePageDraft } from "./page-editor-context";
import { ProfileFields } from "./profile-fields";

export function ProfileNameBioEditor(): ReactElement {
  const draft = usePageDraft();

  return (
    <ProfileFields
      name={draft.name}
      bio={draft.bio}
      readOnly={false}
      onNameChange={draft.setName}
      onBioChange={draft.setBio}
    />
  );
}
