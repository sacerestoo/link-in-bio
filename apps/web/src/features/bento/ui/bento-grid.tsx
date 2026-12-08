import type { ReactElement, ReactNode } from "react";
import { cn } from "@foundly/ui/lib/utils";

export function BentoGrid({
  children,
  className,
}: Readonly<{ children: ReactNode; className?: string }>): ReactElement {
  return (
    <section
      className={cn(
        "mx-auto flex w-max max-w-none min-w-max flex-none flex-col px-6 pt-4 pb-8 in-data-preview:mx-0 in-data-preview:w-full in-data-preview:items-center page-wide:mx-0 page-wide:px-8 page-wide:py-16",
        className,
      )}
    >
      {children}
    </section>
  );
}
