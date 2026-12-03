"use client";

import { useEffect, useRef, type ElementType, type ReactNode, type CSSProperties } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/**
 * Restrained motion helpers for the alumni pages. Content is fully visible in the server HTML;
 * animation is only armed after mount and never with reduced motion.
 */

/** Adds data-in when the element enters the viewport. Children with `.al-rv` stagger in via CSS (--i). */
export function InView({ as: Tag = "div", className, style, children, once = true, id, ...rest }: { as?: ElementType; className?: string; style?: CSSProperties; children: ReactNode; once?: boolean; id?: string; "aria-labelledby"?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      el.dataset.in = "1";
      return;
    }
    el.dataset.armed = "1";
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.in = "1";
          if (once) io.disconnect();
        } else if (!once) delete el.dataset.in;
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once]);
  return (
    <Tag ref={ref} className={className} style={style} id={id} {...rest}>
      {children}
    </Tag>
  );
}

/** Counts up to `value` when scrolled into view. Renders the final number on the server. */
export function CountUp({ value, duration = 1.6, suffix = "" }: { value: number; duration?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !("IntersectionObserver" in window)) return;
    const fmt = (n: number) => `${Math.round(n).toLocaleString("en-IN")}${suffix}`;
    const obj = { n: 0 };
    let tween: gsap.core.Tween | null = null;
    el.textContent = fmt(0);
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        tween = gsap.to(obj, { n: value, duration, ease: "power3.out", onUpdate: () => (el.textContent = fmt(obj.n)) });
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      tween?.kill();
      el.textContent = fmt(value);
    };
  }, [value, duration, suffix]);
  return (
    <span ref={ref} className="al-num">
      {`${value.toLocaleString("en-IN")}${suffix}`}
    </span>
  );
}
