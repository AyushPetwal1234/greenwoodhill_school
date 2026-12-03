"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import clsx from "clsx";

/**
 * Fade-and-rise on scroll. Content is visible without JavaScript: the hidden state exists only once
 * `.dir-d.d-js` is set (see JsFlag). Reduced motion and missing IntersectionObserver show everything at once.
 */
export default function Reveal({ children, className, delay = 0, as: Tag = "div", style, "data-img-slot": slot }: { "data-img-slot"?: string; children: ReactNode; className?: string; delay?: number; as?: "div" | "li" | "section" | "article"; style?: CSSProperties }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("is-in");
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("is-in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const T = Tag as "div";
  return (
    <T data-img-slot={slot} ref={ref as React.RefObject<HTMLDivElement>} className={clsx("d-rv", className)} style={{ ...style, ["--rv-delay" as string]: `${delay}ms` }}>
      {children}
    </T>
  );
}

/** Marks the page as scripted so reveal states can apply. */
export function JsFlag() {
  useEffect(() => {
    const root = document.querySelector(".dir-d");
    root?.classList.add("d-js");
    return () => root?.classList.remove("d-js");
  }, []);
  return null;
}
