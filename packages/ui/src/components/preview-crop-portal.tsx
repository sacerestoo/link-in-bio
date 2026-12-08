"use client";

import {
  Fragment,
  useLayoutEffect,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

// The preview frame clips its children, so while a crop is open inside it the
// editor is drawn in a body portal over the item (grid items are transformed,
// so position: fixed inside them would still be clipped).
export function PreviewCropPortal({
  editorRef,
  isOpen,
  children,
}: Readonly<{
  editorRef: RefObject<HTMLDivElement | null>;
  isOpen: boolean;
  children: ReactNode;
}>): ReactElement {
  const [box, setBox] = useState<CSSProperties | null>(null);

  useLayoutEffect(() => {
    const editor = editorRef.current;
    if (
      !isOpen ||
      editor === null ||
      editor.closest("[data-preview]") === null
    ) {
      setBox(null);
      return;
    }
    const { top, left, width, height } = editor.getBoundingClientRect();
    setBox({
      top,
      left,
      width,
      height,
      borderRadius: getComputedStyle(editor).borderRadius,
    });
  }, [editorRef, isOpen]);

  if (box === null) return <Fragment>{children}</Fragment>;
  return createPortal(
    <div
      data-image-crop-portal=""
      data-preview=""
      className="pointer-events-none fixed z-100000"
      style={box}
    >
      {children}
    </div>,
    document.body,
  );
}
