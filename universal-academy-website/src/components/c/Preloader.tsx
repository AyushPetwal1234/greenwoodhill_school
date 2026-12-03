"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { brand } from "@/content/media";
import { brandV2 } from "@/content/brand";
import { school } from "@/content/school";
import { isFirstVisit } from "./ui";
import { prefersReducedMotion } from "@/lib/gsap";

const FOUNDED = school.founded.year;
const YEARS = Math.max(1, new Date().getFullYear() - FOUNDED);
/** Ring text: the motto and the founding year, sized by textLength to fill the circle. */
const RING = `${brandV2.tagline.toUpperCase()} · ${school.city.toUpperCase()} · SINCE ${FOUNDED} ·`;

/**
 * DSTU-style logo reveal: the crest on near-black, circular text turning around it,
 * a counter running from the founding year to this year that settles on the gold count of years
 * (13 in 2026: Greenwood opened in April 2013), then the curtain lifts.
 * First visit per session only; ≤ 1.8 s. The exit is pure CSS so the page never stays covered.
 */
export default function Preloader() {
  const [state, setState] = useState<"run" | "gone">("run");
  const yearRef = useRef<HTMLSpanElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFirstVisit() || prefersReducedMotion()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot decision after mount (sessionStorage is client-only)
      setState("gone");
      return;
    }
    document.documentElement.classList.add("c-loading");
    const start = performance.now();
    let raf = 0;
    const DUR = 900;
    const tick = (now: number) => {
      const t = Math.min(1, (now - 120 - start) / DUR);
      const e = t <= 0 ? 0 : 1 - Math.pow(1 - t, 3);
      if (yearRef.current) yearRef.current.textContent = String(FOUNDED + Math.round(YEARS * e));
      if (t < 1) raf = requestAnimationFrame(tick);
      else rootRef.current?.classList.add("is-settled");
    };
    raf = requestAnimationFrame(tick);
    const done = window.setTimeout(() => {
      document.documentElement.classList.remove("c-loading");
      setState("gone");
    }, 1850);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(done);
      document.documentElement.classList.remove("c-loading");
    };
  }, []);

  if (state === "gone") return null;

  return (
    <div ref={rootRef} className="c-pre" aria-hidden>
      <div className="c-pre__ring">
        <svg viewBox="0 0 300 300" className="c-pre__text">
          <defs>
            <path id="c-pre-circle" d="M150 150 m-122 0 a122 122 0 1 1 244 0 a122 122 0 1 1 -244 0" />
          </defs>
          <circle cx="150" cy="150" r="138" fill="none" stroke="currentColor" strokeWidth=".5" opacity=".35" />
          <text>
            <textPath href="#c-pre-circle" textLength="764" lengthAdjust="spacing">
              {RING}
            </textPath>
          </text>
        </svg>
        <div className="c-pre__core">
          <Image src={brand.crest.src} width={brand.crest.width} height={brand.crest.height} alt="" className="c-pre__crest" preload />
          <span ref={yearRef} className="c-pre__year">
            {FOUNDED}
          </span>
          <span className="c-pre__fifteen">{YEARS}</span>
          <span className="c-pre__sub">Years of excellence</span>
        </div>
      </div>
    </div>
  );
}
