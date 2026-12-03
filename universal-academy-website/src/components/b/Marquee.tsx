"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { school, thisWeek } from "@/content/school";

const WORDS = ["LABS", "SPORT", "STAGE", "LIBRARY", "MUSIC", "DEBATE"];

function Row() {
  return (
    <>
      {WORDS.map((w, i) => (
        <span key={w} className="b-marq-word" data-o={i % 2 ? "1" : "0"}>
          {w}
          <span className="b-marq-star" aria-hidden>
            ✶
          </span>
        </span>
      ))}
    </>
  );
}

/** Giant word band that speeds up, flips direction and leans with scroll velocity. */
export default function Marquee() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const row = root.current?.querySelector<HTMLElement>(".b-marq-row");
      if (!row || prefersReducedMotion()) return;
      let x = 0;
      let dir = -1;
      let boost = 0;
      let skew = 0;
      const half = () => row.scrollWidth / 2;
      const wrap = (v: number) => {
        const h = half();
        return h ? gsap.utils.wrap(-h, 0, v) : 0;
      };
      const setX = gsap.quickSetter(row, "x", "px");
      const setSkew = gsap.quickSetter(row, "skewX", "deg");

      const st = ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          const v = self.getVelocity();
          dir = self.direction === 1 ? -1 : 1;
          boost = Math.min(Math.abs(v) / 120, 26);
          skew = gsap.utils.clamp(-14, 14, -v / 220);
        },
      });

      let curSkew = 0;
      const tick = (_t: number, dt: number) => {
        const speed = (1.3 + boost) * (dt / 16.67);
        x = wrap(x + dir * speed);
        boost *= 0.92;
        skew *= 0.9;
        curSkew += (skew - curSkew) * 0.15;
        setX(x);
        setSkew(curSkew);
      };
      gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        st.kill();
      };
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative">
      <p className="sr-only">Labs, sport, stage, library, music, debate.</p>
      <div className="b-marq" aria-hidden>
        <div className="b-marq-row">
          <Row />
          <Row />
        </div>
      </div>
      <div className="b-tape" aria-hidden>
        <div className="b-tape-row">
          {[0, 1].map((k) => (
            <span key={k} className="flex">
              {Array.from({ length: 4 }).map((_, i) => (
                <span key={i}>
                  This week at Greenwood ✶ Episode {thisWeek.week} ✶ {thisWeek.range} ✶ {school.grades} ✶
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
