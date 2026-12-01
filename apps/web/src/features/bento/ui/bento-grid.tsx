import type { ReactElement, ReactNode } from "react";

export function BentoGrid({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <section className="mx-auto flex min-h-0 w-full max-w-107 min-w-0 flex-1 flex-col px-6 pt-4 pb-8 page-wide:mx-0 page-wide:w-4xl page-wide:max-w-none page-wide:shrink-0 page-wide:px-8 page-wide:py-16">
      {children}
    </section>
  );
}
