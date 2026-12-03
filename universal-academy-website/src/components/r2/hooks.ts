"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from "react";

/** True once the element has scrolled into view (stays true unless `once` is false). */
export function useInView<T extends Element>(ref: RefObject<T | null>, { once = true, margin = "0px 0px -10% 0px" } = {}) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          if (once) io.disconnect();
        } else if (!once) setSeen(false);
      },
      { rootMargin: margin, threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, once, margin]);
  return seen;
}

/** Reads prefers-reduced-motion and keeps it current. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Width of an element, kept current. 0 until measured. */
export function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    setW(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Counts from 0 to `target` when `active` turns true; counts again when `target` changes. */
export function useCountUp(target: number, active: boolean, { duration = 1400, decimals = 0 } = {}) {
  const reduced = useReducedMotion();
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active || reduced) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setVal(target * easeOut(p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, duration, reduced]);
  return Number((reduced && active ? target : val).toFixed(decimals));
}

const mem = new Map<string, string>();
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const read = (key: string) => {
  try {
    return window.localStorage.getItem(key) ?? mem.get(key) ?? "";
  } catch {
    return mem.get(key) ?? "";
  }
};
const write = (key: string, val: string) => {
  mem.set(key, val);
  try {
    window.localStorage.setItem(key, val);
  } catch {
    /* storage blocked: the value stays in memory for this visit */
  }
  listeners.forEach((l) => l());
};
const parse = <T,>(raw: string, initial: T): T => {
  try {
    return raw ? (JSON.parse(raw) as T) : initial;
  } catch {
    return initial;
  }
};

/** localStorage state that never throws (private mode, blocked storage). Server render and first paint use `initial`. */
export function useStored<T>(key: string, initial: T): [T, (next: T | ((p: T) => T)) => void] {
  const [first] = useState(initial);
  const raw = useSyncExternalStore(subscribe, () => read(key), () => "");
  const val = useMemo(() => parse(raw, first), [raw, first]);
  const set = useCallback(
    (next: T | ((p: T) => T)) => {
      const prev = parse(read(key), first);
      write(key, JSON.stringify(typeof next === "function" ? (next as (p: T) => T)(prev) : next));
    },
    [key, first],
  );
  return [val, set];
}

/** Arrow-key handling for a radiogroup of buttons (roving focus). Attach to each radio's onKeyDown. */
export function radioKeys(e: React.KeyboardEvent<HTMLElement>) {
  const k = e.key;
  const fwd = k === "ArrowRight" || k === "ArrowDown";
  const back = k === "ArrowLeft" || k === "ArrowUp";
  if (!fwd && !back) return;
  const group = e.currentTarget.closest("[role=radiogroup]");
  if (!group) return;
  const radios = Array.from(group.querySelectorAll<HTMLElement>("[role=radio]"));
  const i = radios.indexOf(e.currentTarget);
  const next = radios[(i + (fwd ? 1 : -1) + radios.length) % radios.length];
  e.preventDefault();
  next.focus();
  next.click();
}
