"use client";

import { useRef, type ReactNode } from "react";
import Icon from "../icons";

/** A horizontal scroll-snap rail with previous / next buttons. Scrolls inside its tile, never the page. */
export default function Rail({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const go = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <div className="ob-rail">
      <div className="ob-rail__btns">
        <button type="button" className="ob-round" onClick={() => go(-1)} aria-label={`Previous ${label}`}>
          <Icon name="arrow" size={16} style={{ transform: "scaleX(-1)" }} />
        </button>
        <button type="button" className="ob-round" onClick={() => go(1)} aria-label={`Next ${label}`}>
          <Icon name="arrow" size={16} />
        </button>
      </div>
      <ul ref={ref} className="ob-rail__track" aria-label={label}>
        {children}
      </ul>
    </div>
  );
}
