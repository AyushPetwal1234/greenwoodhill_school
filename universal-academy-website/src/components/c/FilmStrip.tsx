"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { school } from "@/content/school";
import { Photo } from "./ui";

const ROW_A = ["film-campus-2", "film-lab-teacher", "film-guitar", "film-cricket", "film-kg", "film-drama", "film-header", "film-keys"];
const ROW_B = ["film-badminton-2", "film-lab-pour", "film-run", "film-play", "film-lab-beaker", "film-football", "film-badminton", "film-lab-hands"];

/** Two rows of stills from the school's own film, sliding in opposite directions as you scroll. */
export default function FilmStrip() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const st = { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.6 };
      gsap.fromTo(".c-strip__row--a", { xPercent: 0 }, { xPercent: -22, ease: "none", scrollTrigger: st });
      gsap.fromTo(".c-strip__row--b", { xPercent: -22 }, { xPercent: 0, ease: "none", scrollTrigger: { ...st } });
    },
    { scope: root },
  );
  return (
    <section ref={root} className="c-strip" aria-label="Scenes from the campus film">
      <p className="c-strip__cap">
        <span>From the campus film</span>
        <span>A day at {school.name.split(" ").slice(0, 2).join(" ")}</span>
      </p>
      {[ROW_A, ROW_B].map((row, r) => (
        <div key={r} className={`c-strip__row ${r ? "c-strip__row--b" : "c-strip__row--a"}`} aria-hidden={r === 1}>
          {[...row, ...row.slice(0, 3)].map((k, i) => (
            <div key={`${k}-${i}`} className="c-strip__frame">
              <Photo k={k} eager sizes="(min-width:1024px) 22vw, 60vw" alt={r === 1 || i >= row.length ? "" : undefined} />
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
