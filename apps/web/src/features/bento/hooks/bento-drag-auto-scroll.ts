import { WIDE_LAYOUT_BASE_WIDTH_REM } from "@foundly/domain/bento-layout";

type PointerPoint = Readonly<{ x: number; y: number }>;

const AUTO_SCROLL_EDGE_SIZE = 160;
const AUTO_SCROLL_MAX_SPEED = 1800;
const WIDE_QUERY = `(min-width: ${WIDE_LAYOUT_BASE_WIDTH_REM}rem)`;

function isDesktopWindowScroll(element: HTMLElement): boolean {
  if (!window.matchMedia(WIDE_QUERY).matches) return false;
  if (element.closest("[data-preview]")) return false;

  for (
    let current = element.parentElement;
    current;
    current = current.parentElement
  ) {
    const { overflowY } = window.getComputedStyle(current);
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      current.scrollHeight > current.clientHeight
    ) {
      return false;
    }
  }

  const page = document.scrollingElement;
  return page !== null && page.scrollHeight > page.clientHeight;
}

function getAutoScrollSpeed(pointerY: number): number {
  if (pointerY >= 0 && pointerY < AUTO_SCROLL_EDGE_SIZE) {
    return (
      -AUTO_SCROLL_MAX_SPEED * Math.sqrt(1 - pointerY / AUTO_SCROLL_EDGE_SIZE)
    );
  }

  const distanceFromBottom = window.innerHeight - pointerY;
  if (distanceFromBottom >= 0 && distanceFromBottom < AUTO_SCROLL_EDGE_SIZE) {
    return (
      AUTO_SCROLL_MAX_SPEED *
      Math.sqrt(1 - distanceFromBottom / AUTO_SCROLL_EDGE_SIZE)
    );
  }

  return 0;
}

export const createBentoDragAutoScroll = () => {
  let enabled = false;
  let pointer: PointerPoint | null = null;
  let frameId: number | null = null;
  let lastTime: number | null = null;
  let looping = false;

  const schedule = (): void => {
    looping = true;
    frameId = window.requestAnimationFrame(run);
  };

  const cancel = (): void => {
    if (frameId !== null) window.cancelAnimationFrame(frameId);
    frameId = null;
    lastTime = null;
    looping = false;
  };

  function run(time: number): void {
    looping = true;
    if (!enabled || !pointer) {
      looping = false;
      return;
    }

    const elapsed = Math.min(lastTime === null ? 16.67 : time - lastTime, 50);
    lastTime = time;
    const step = (getAutoScrollSpeed(pointer.y) * elapsed) / 1000;
    if (step === 0) {
      looping = false;
      return;
    }

    const before = window.scrollY;
    window.scrollBy(0, step);
    if (window.scrollY === before) {
      looping = false;
      return;
    }

    schedule();

    // react-draggable/RGL only advance on document mousemove events.
    document.dispatchEvent(
      new MouseEvent("mousemove", {
        bubbles: true,
        buttons: 1,
        clientX: pointer.x,
        clientY: pointer.y,
      }),
    );
  }

  const start = (element: HTMLElement, point: PointerPoint | null): void => {
    cancel();
    enabled = isDesktopWindowScroll(element);
    pointer = point;
  };

  const move = (point: PointerPoint): void => {
    if (!enabled) return;
    const previous = pointer;
    pointer = point;
    if (looping || previous === null) return;

    const speed = getAutoScrollSpeed(point.y);
    const movingTowardEdge =
      (speed < 0 && point.y < previous.y) ||
      (speed > 0 && point.y > previous.y);
    if (movingTowardEdge) schedule();
  };

  const stop = (): void => {
    cancel();
    enabled = false;
    pointer = null;
  };

  return { start, move, stop };
};
