"use client";

import type { PageResponse } from "@foundly/domain/page";
import {
  createContext,
  useContext,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  usePageAutosave,
  type PageAutosaveDraft,
} from "../hooks/use-page-autosave";

type PageEditorSessionProps = Readonly<{
  page: PageResponse;
  onRender: (draft: PageAutosaveDraft) => ReactNode;
}>;

const PageEditorContext = createContext<PageAutosaveDraft | null>(null);

export const usePageDraft = (): PageAutosaveDraft => {
  const draft = useContext(PageEditorContext);
  if (draft === null)
    throw new Error("ProfileNameBioEditor requires a PageEditorProvider.");
  return draft;
};

export function PageEditorProvider({
  draft,
  children,
}: Readonly<{ draft: PageAutosaveDraft; children: ReactNode }>): ReactElement {
  return (
    <PageEditorContext.Provider value={draft}>
      {children}
    </PageEditorContext.Provider>
  );
}

export function PageEditorSession({
  page,
  onRender,
}: PageEditorSessionProps): ReactElement {
  const draft = usePageAutosave(page.handle, page);

  return (
    <PageEditorProvider draft={draft}>{onRender(draft)}</PageEditorProvider>
  );
}
