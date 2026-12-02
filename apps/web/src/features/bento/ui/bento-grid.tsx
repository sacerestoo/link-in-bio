import type { CSSProperties, ReactElement, ReactNode } from "react";
import {
  bentoGridStyle,
  type BentoGridStyle,
} from "@grabbin/domain/bento-layout";
import { cn } from "@grabbin/ui/lib/utils";

const bentoGridReactStyle: CSSProperties & BentoGridStyle = {
  ...bentoGridStyle,
};

export function BentoGrid({
  children,
  className,
}: Readonly<{ children: ReactNode; className?: string }>): ReactElement {
  return (
    <section
      className={cn(
        "mx-auto flex min-h-0 w-max max-w-none min-w-max flex-none flex-col px-6 pt-4 pb-8 page-wide:mx-0 page-wide:px-8 page-wide:py-16",
        className,
      )}
      style={bentoGridReactStyle}
    >
      {children}
    </section>
  );
}
