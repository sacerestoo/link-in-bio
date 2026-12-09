import {
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { useRef } from "react";

type PointerPoint = Readonly<{ x: number; y: number }>;

const MAX_DRAG_VELOCITY = 1400;
const MAX_DRAG_ROTATION = MAX_DRAG_VELOCITY * 0.012;
const DRAG_ROTATION_SPRING = { stiffness: 500, damping: 35, mass: 0.25 };
const VELOCITY_RANGE = [-MAX_DRAG_VELOCITY, 0, MAX_DRAG_VELOCITY];

export const useBentoDragTilt = () => {
  const reduceMotion = useReducedMotion() ?? false;
  const elementRef = useRef<HTMLElement | null>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(
    useTransform(useVelocity(pointerY), VELOCITY_RANGE, [
      `${MAX_DRAG_ROTATION}deg`,
      "0deg",
      `${-MAX_DRAG_ROTATION}deg`,
    ]),
    DRAG_ROTATION_SPRING,
  );
  const rotateZ = useSpring(
    useTransform(useVelocity(pointerX), VELOCITY_RANGE, [
      `${-MAX_DRAG_ROTATION}deg`,
      "0deg",
      `${MAX_DRAG_ROTATION}deg`,
    ]),
    DRAG_ROTATION_SPRING,
  );

  const writeTilt = (x: string, z: string): void => {
    elementRef.current?.style.setProperty("--bento-drag-rotate-x", x);
    elementRef.current?.style.setProperty("--bento-drag-rotate-z", z);
  };
  const resetTilt = (): void => {
    rotateX.jump("0deg");
    rotateZ.jump("0deg");
    writeTilt("0deg", "0deg");
  };

  useMotionValueEvent(rotateX, "change", (x) => {
    if (!reduceMotion) writeTilt(x, rotateZ.get());
  });
  useMotionValueEvent(rotateZ, "change", (z) => {
    if (!reduceMotion) writeTilt(rotateX.get(), z);
  });

  const start = (element: HTMLElement, pointer: PointerPoint): void => {
    elementRef.current = element;
    resetTilt();
    pointerX.jump(pointer.x);
    pointerY.jump(pointer.y);
  };

  const move = (pointer: PointerPoint): void => {
    if (reduceMotion) return;
    pointerX.set(pointer.x);
    pointerY.set(pointer.y);
  };

  const stop = (): void => {
    resetTilt();
    elementRef.current = null;
  };

  return { start, move, stop };
};
