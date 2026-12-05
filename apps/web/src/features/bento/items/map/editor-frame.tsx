import type { BentoItem } from "@foundly/domain/bento";
import type { ComponentProps, ReactElement } from "react";
import { BentoItemEditorFrame } from "../../ui/bento-item-editor-frame";
import { BentoMapInteractionProvider } from "./interaction";

type MapItem = Extract<BentoItem, { type: "map" }>;

type BentoMapEditorFrameProps = Omit<
  ComponentProps<typeof BentoItemEditorFrame>,
  "item"
> & {
  item: MapItem;
};

export function BentoMapEditorFrame(
  props: BentoMapEditorFrameProps,
): ReactElement {
  return (
    <BentoMapInteractionProvider>
      <BentoItemEditorFrame {...props} />
    </BentoMapInteractionProvider>
  );
}
