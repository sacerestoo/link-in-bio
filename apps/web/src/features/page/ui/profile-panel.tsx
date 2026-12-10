import type { ReactNode } from "react";

export function ProfilePanel({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="mx-auto flex w-full max-w-107 shrink-0 flex-col items-center justify-start overflow-visible bg-background p-6 px-6 pt-8 page-wide:sticky page-wide:top-0 page-wide:mx-0 page-wide:min-h-[calc(100svh-4.375rem)] page-wide:w-2xl page-wide:max-w-none page-wide:min-w-0 page-wide:shrink page-wide:items-start page-wide:justify-between page-wide:gap-8 page-wide:self-start page-wide:px-16 page-wide:pt-16">
      <div className="bento-item-enter profile-enter mb-4 flex w-full min-w-0 flex-col gap-8">
        {children}
      </div>
    </main>
  );
}
