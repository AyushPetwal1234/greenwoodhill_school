"use client";

import { useId, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";

/**
 * Phones only: shows the top of a long block and a "Show more" button; everything stays in the DOM and reachable.
 * Opening and closing animate the height. From 768px up it renders its children untouched.
 */
export default function Peek({ height, label = "Show more", children, className = "" }: { height: number; label?: string; children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const id = useId();

  const toggle = () => {
    const el = body.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!el || reduced) return setOpen((o) => !o);
    if (!open) {
      const from = el.clientHeight;
      el.style.maxHeight = `${from}px`;
      setOpen(true);
      requestAnimationFrame(() => {
        gsap.to(el, { maxHeight: el.scrollHeight, duration: 0.7, ease: "power3.inOut", onComplete: () => void (el.style.maxHeight = "") });
        gsap.fromTo(el.children, { opacity: 0.6 }, { opacity: 1, duration: 0.6, stagger: 0.04, clearProps: "opacity" });
      });
    } else {
      const from = el.scrollHeight;
      gsap.fromTo(el, { maxHeight: from }, { maxHeight: height, duration: 0.55, ease: "power3.inOut", onComplete: () => { setOpen(false); el.style.maxHeight = ""; } });
    }
  };

  return (
    <div className={`peek ${className}`} data-open={open ? "true" : "false"} style={{ ["--peek" as string]: `${height}px` }}>
      <div ref={body} className="peek__body" id={id}>{children}</div>
      <button type="button" className="peek__btn e-btn e-btn--soft" aria-expanded={open} aria-controls={id} onClick={toggle}>
        {open ? "Show less" : label}
      </button>
    </div>
  );
}
