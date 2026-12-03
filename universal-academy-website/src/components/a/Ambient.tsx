"use client";

import clsx from "clsx";
import { useEffect, useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";

const RIDGES = [
  "M0 120 L0 70 L90 46 L170 62 L270 30 L360 54 L450 38 L560 66 L650 34 L760 58 L860 26 L960 50 L1060 40 L1160 64 L1260 36 L1360 56 L1440 44 L1440 120Z",
  "M0 120 L0 84 L110 70 L230 88 L340 64 L470 86 L590 70 L700 90 L820 66 L950 84 L1080 72 L1200 92 L1320 74 L1440 86 L1440 120Z",
];

/**
 * Cheap background motion for a section: drifting mist (CSS transforms on soft gradients),
 * an optional light sweep, and optional layered hills that parallax with scroll.
 * Animations only run while the section is on screen.
 */
export default function Ambient({
  mist = true,
  sweep = false,
  hills = false,
  tone = "light",
  hillColors,
}: {
  mist?: boolean;
  sweep?: boolean;
  hills?: boolean;
  tone?: "light" | "dark" | "warm";
  hillColors?: [string, string];
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle("is-on", e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      if (!hills || prefersReducedMotion() || !ref.current) return;
      const host = ref.current.parentElement;
      gsap.utils.toArray<SVGElement>(".a-amb__hill", ref.current).forEach((h, i) => {
        gsap.fromTo(h, { yPercent: 40 + i * 25 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: host, start: "top bottom", end: "bottom bottom", scrub: true } });
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={clsx("a-amb", `a-amb--${tone}`)} aria-hidden>
      {mist && (
        <>
          <span className="a-amb__m a-amb__m1" />
          <span className="a-amb__m a-amb__m2" />
        </>
      )}
      {sweep && <span className="a-amb__sweep" />}
      {hills &&
        RIDGES.map((d, i) => (
          <svg key={i} className={`a-amb__hill a-amb__hill--${i}`} viewBox="0 0 1440 120" preserveAspectRatio="none" style={hillColors ? { fill: hillColors[i] } : undefined}>
            <path d={d} />
          </svg>
        ))}
    </div>
  );
}
