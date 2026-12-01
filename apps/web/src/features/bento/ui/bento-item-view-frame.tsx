import type { BentoItem } from "@grabbin/domain/bento";
import type { BentoSizePreset } from "@grabbin/domain/bento-layout";
import type { CSSProperties, ReactElement, ReactNode } from "react";

type BentoItemViewFrameProps = Readonly<{
  item: BentoItem;
  children: ReactNode;
}>;

type BentoItemViewStyle = CSSProperties & {
  "--bento-compact-radius": string;
  "--bento-wide-radius": string;
};

export const getBentoItemRadius = (
  item: BentoItem,
  preset: BentoSizePreset,
): number => {
  if (item.type === "section") return 20;
  if (preset === "halfBanner") return 20;
  if (preset === "squareLarge") return 28;
  return 24;
};

export function BentoItemViewFrame({
  item,
  children,
}: BentoItemViewFrameProps): ReactElement {
  const style: BentoItemViewStyle = {
    "--bento-compact-radius": `${getBentoItemRadius(item, item.layouts.compact.preset)}px`,
    "--bento-wide-radius": `${getBentoItemRadius(item, item.layouts.wide.preset)}px`,
  };

  return (
    <article
      className="h-full min-h-0 min-w-0 overflow-hidden [border-radius:var(--bento-compact-radius)] page-wide:[border-radius:var(--bento-wide-radius)]"
      style={style}
    >
      {children}
    </article>
  );
}
