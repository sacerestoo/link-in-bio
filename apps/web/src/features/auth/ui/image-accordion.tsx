"use client";

// Bencho image accordion, licensed under MIT. See ../image-accordion-license.md.

import { useEffect, useRef, useState } from "react";

const springOf = (tune: number) => ({
  k: 0.08 + (tune / 100) * 0.16,
  d: 0.62 + (tune / 100) * 0.2,
});

function useSpring(target: number, tune = 50, instant = false) {
  const [at, setAt] = useState(target);
  const cur = useRef(target);
  const vel = useRef(0);
  const raf = useRef(0);

  useEffect(() => {
    if (instant) {
      cur.current = target;
      vel.current = 0;
      return () => {};
    }
    const { k, d } = springOf(tune);
    let prev = 0;
    const tick = (t: number) => {
      const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1;
      prev = t;
      vel.current += (target - cur.current) * k * dt;
      vel.current *= Math.pow(d, dt);
      cur.current += vel.current * dt;
      if (
        Math.abs(target - cur.current) < 0.02 &&
        Math.abs(vel.current) < 0.02
      ) {
        cur.current = target;
        vel.current = 0;
        setAt(target);
        raf.current = 0;
        return;
      }
      setAt(cur.current);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [target, tune, instant]);

  return at;
}

const stillness = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const SHOTS: { name: string; src: string }[] = [
  {
    name: "bird",
    src: "https://bencho.dev/lab/shot-bird.jpg",
  },
  {
    name: "cow",
    src: "https://bencho.dev/lab/shot-cow.jpg",
  },
  {
    name: "house",
    src: "https://bencho.dev/lab/shot-house.jpg",
  },
  {
    name: "man",
    src: "https://bencho.dev/lab/shot-man.jpg",
  },
  {
    name: "queue",
    src: "https://bencho.dev/lab/shot-queue.jpg",
  },
];

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

const W = 352;
const H = 198;

const PICS = SHOTS;

const RMAX = 12;

const lift = (open: number) => 0.4 + (clamp(open, 0, 100) / 100) * 2.8;

const fall = (d: number, reach: number) => {
  const s = 0.35 + (clamp(reach, 0, 100) / 100) * 0.9;
  return Math.exp(-((d / s) ** 2));
};

type ImageAccordionProps = Readonly<{
  open?: number;
  reach?: number;
  bounce?: number;
  gap?: number;
}>;

export default function ImageAccordion({
  open = 50,
  reach = 35,
  bounce = 10,
  gap = 8,
}: ImageAccordionProps = {}) {
  const [at, setAt] = useState<number | null>(null);
  const still = stillness();

  const want = (i: number) =>
    at === null ? 0 : fall(Math.abs(i - at), reach) * 100;
  const a0 = useSpring(want(0), bounce, still);
  const a1 = useSpring(want(1), bounce, still);
  const a2 = useSpring(want(2), bounce, still);
  const a3 = useSpring(want(3), bounce, still);
  const a4 = useSpring(want(4), bounce, still);
  const swell = [a0, a1, a2, a3, a4];

  const g = clamp(gap, 0, 20);
  const k = lift(open);

  return (
    <div
      className="bencho-image-accordion"
      style={{
        width: "100%",
        maxWidth: W,
        aspectRatio: `${W} / ${H}`,
        gap: g,
        borderRadius: Math.min(RMAX, g),
      }}
      onPointerOut={(event) => {
        const nextTarget = event.relatedTarget;
        if (
          !(nextTarget instanceof Node) ||
          !event.currentTarget.contains(nextTarget)
        ) {
          setAt(null);
        }
      }}
      onPointerCancel={() => {
        setAt(null);
      }}
    >
      {PICS.map((pic, i) => {
        const u = swell[i] / 100;
        return (
          <div
            key={pic.name}
            className="bencho-image-accordion__cell"
            data-open={at === i || undefined}
            style={{
              flexGrow: 1 + k * u,
              borderRadius: Math.min(RMAX, g),
            }}
            onPointerEnter={() => {
              if (at === i) return;
              setAt(i);
            }}
          >
            <img
              src={pic.src}
              alt=""
              draggable={false}
            />
          </div>
        );
      })}
    </div>
  );
}
