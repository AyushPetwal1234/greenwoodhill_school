"use client";

import { useEffect, useRef } from "react";

/**
 * Startup + scroll-out for a mockup hero.
 * - Any key press, tap or wheel in the first 2.6 s adds `is-skipped` (intro jumps to its end state).
 * - Scrolling sets `--p` (0 to 1) on the hero so the hero can ease out into the page.
 * Reduced motion is handled in CSS (no intro, no scroll effect).
 */
export function useHero<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const skip = () => el.classList.add("is-skipped");
    const evs = ["keydown", "pointerdown", "wheel"] as const;
    evs.forEach((e) => window.addEventListener(e, skip, { passive: true, once: true }));
    const t = window.setTimeout(() => evs.forEach((e) => window.removeEventListener(e, skip)), 2600);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const on = () => {
      raf = 0;
      const h = el.offsetHeight || 1;
      const p = Math.min(1, Math.max(0, window.scrollY / h));
      el.style.setProperty("--p", p.toFixed(3));
    };
    const h = () => {
      if (!raf) raf = requestAnimationFrame(on);
    };
    if (!still) window.addEventListener("scroll", h, { passive: true });
    return () => {
      window.clearTimeout(t);
      evs.forEach((e) => window.removeEventListener(e, skip));
      window.removeEventListener("scroll", h);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return ref;
}
