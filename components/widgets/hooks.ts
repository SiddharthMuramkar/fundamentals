"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** `value`, settled for `delay` ms. For polite live-region announcements. */
export function useDebouncedValue<T>(value: T, delay = 600): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return settled;
}

/** Content-box width of an element, tracked with ResizeObserver. */
export function useElementWidth<E extends HTMLElement>(fallback: number): [RefObject<E | null>, number] {
  const ref = useRef<E>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(1, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Animates a fixed-length number array toward `target` with rAF (ease-out),
 * so chart geometry glides at 60fps while inputs are dragged. Snaps when the
 * length changes or reduced motion is set. Purely presentational.
 */
export function useTweenedArray(target: readonly number[], duration = 220): readonly number[] {
  const [current, setCurrent] = useState(target);
  const currentRef = useRef(target);
  const key = target.join(",");

  useEffect(() => {
    const from = currentRef.current;
    if (from.length !== target.length || prefersReducedMotion()) {
      currentRef.current = target;
      setCurrent(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - t, 4);
      const next = target.map((v, i) => from[i] + (v - from[i]) * e);
      currentRef.current = next;
      setCurrent(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures target's contents
  }, [key, duration]);

  return current;
}
