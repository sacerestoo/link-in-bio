import type { EventCallback } from "react-grid-layout";
import { useCallback, useEffect, useRef } from "react";
import { createBentoDragAutoScroll } from "./bento-drag-auto-scroll";
import { useBentoDragTilt } from "./use-bento-drag-tilt";

type PointerPoint = Readonly<{ x: number; y: number }>;

type DragStartPosition = Readonly<{
  pointerX: number;
  pointerY: number;
  gridLeft: number;
  gridTop: number;
  scrollLeft: number;
  scrollTop: number;
  scaleX: number;
  scaleY: number;
}>;

function getPointerPoint(event: Event): PointerPoint | null {
  if (
    "clientX" in event &&
    "clientY" in event &&
    typeof event.clientX === "number" &&
    typeof event.clientY === "number"
  ) {
    return { x: event.clientX, y: event.clientY };
  }

  if (typeof TouchEvent === "undefined" || !(event instanceof TouchEvent)) {
    return null;
  }

  const touch = event.touches[0] ?? event.changedTouches[0];
  if (touch === undefined) return null;
  return { x: touch.clientX, y: touch.clientY };
}

function clearPointerTracking(element: HTMLElement): void {
  delete element.dataset.bentoPointerTracking;
  element.style.removeProperty("--bento-drag-start-transform");
  element.style.removeProperty("translate");
}

export const useBentoDragPointer = (): Readonly<{
  onDragStart: EventCallback;
  onDrag: EventCallback;
  onDragStop: EventCallback;
}> => {
  const dragStartRef = useRef<DragStartPosition | null>(null);
  const elementRef = useRef<HTMLElement | null>(null);
  const tiltRef = useRef(useBentoDragTilt());
  const autoScrollRef = useRef(createBentoDragAutoScroll());

  const onDragStart = useCallback<EventCallback>((...args) => {
    const pointer = getPointerPoint(args[4]);
    const element = args[5];
    const grid = element?.parentElement;
    if (!pointer || !element || !grid) return;

    const gridRect = grid.getBoundingClientRect();
    element.style.setProperty(
      "--bento-drag-start-transform",
      getComputedStyle(element).transform,
    );
    element.dataset.bentoPointerTracking = "true";
    dragStartRef.current = {
      pointerX: pointer.x,
      pointerY: pointer.y,
      gridLeft: gridRect.left,
      gridTop: gridRect.top,
      scrollLeft: grid.scrollLeft,
      scrollTop: grid.scrollTop,
      scaleX: grid.clientWidth > 0 ? gridRect.width / grid.clientWidth : 1,
      scaleY: grid.clientHeight > 0 ? gridRect.height / grid.clientHeight : 1,
    };
    elementRef.current = element;
    tiltRef.current.start(element, pointer);
    autoScrollRef.current.start(element, pointer);
  }, []);

  const onDrag = useCallback<EventCallback>((...args) => {
    const pointer = getPointerPoint(args[4]);
    const element = args[5];
    const start = dragStartRef.current;
    const grid = element?.parentElement;
    if (!pointer || !element || !start || !grid) return;

    const gridRect = grid.getBoundingClientRect();
    const deltaX =
      (pointer.x - start.pointerX - (gridRect.left - start.gridLeft)) /
        start.scaleX +
      grid.scrollLeft -
      start.scrollLeft;
    const deltaY =
      (pointer.y - start.pointerY - (gridRect.top - start.gridTop)) /
        start.scaleY +
      grid.scrollTop -
      start.scrollTop;

    element.style.translate = `${deltaX}px ${deltaY}px`;
    elementRef.current = element;
    tiltRef.current.move(pointer);
    autoScrollRef.current.move(pointer);
  }, []);

  const onDragStop = useCallback<EventCallback>((...args) => {
    const element = args[5] ?? elementRef.current;
    if (element) clearPointerTracking(element);
    tiltRef.current.stop();
    autoScrollRef.current.stop();
    dragStartRef.current = null;
    elementRef.current = null;
  }, []);

  useEffect(
    () => () => {
      if (elementRef.current) clearPointerTracking(elementRef.current);
      autoScrollRef.current.stop();
    },
    [],
  );

  return { onDragStart, onDrag, onDragStop };
};
