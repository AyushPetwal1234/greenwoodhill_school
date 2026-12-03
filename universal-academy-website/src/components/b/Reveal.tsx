"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";

/**
 * Scroll reveals for everything inside: elements are only hidden after mount, so the
 * server HTML is complete and readable if JS is slow.
 *   data-reveal="up" | "pop" | "drop" | "wobble"   (batched, staggered)
 *   data-split                                     (heading lines rise out of masks)
 *   data-drift                                     (gradient mesh drifting with scroll)
 */
const FROM: Record<string, gsap.TweenVars> = {
  up: { y: 60, autoAlpha: 0 },
  pop: { scale: 0.94, y: 24, autoAlpha: 0 },
  drop: { y: 48, autoAlpha: 0 },
  wobble: { scale: 0.96, y: 32, autoAlpha: 0, transformOrigin: "20% 100%" },
};
const EASE: Record<string, string> = {
  up: "expo.out",
  pop: "expo.out",
  drop: "expo.out",
  wobble: "back.out(1.4)",
};
const DUR: Record<string, number> = { up: 1, pop: 1, drop: 1, wobble: 1.1 };

export function useReveal(scope: React.RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const root = scope.current;
      if (!root || prefersReducedMotion()) return;

      const heads = gsap.utils.toArray<HTMLElement>("[data-split]", root);
      heads.forEach((h) => {
        SplitText.create(h, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, {
              yPercent: 110,
              transformOrigin: "0 100%",
              duration: 1.1,
              ease: "expo.out",
              stagger: 0.08,
              scrollTrigger: { trigger: h, start: "top 88%", once: true },
            }),
        });
      });

      // Gradient meshes drift slowly with scroll (transform only, cheap).
      gsap.utils.toArray<HTMLElement>("[data-drift]", root).forEach((m, i) => {
        gsap.fromTo(
          m,
          { yPercent: -8, xPercent: i % 2 ? 4 : -4, rotation: -6 },
          {
            yPercent: 8,
            xPercent: i % 2 ? -4 : 4,
            rotation: 6,
            ease: "none",
            scrollTrigger: { trigger: m.parentElement, start: "top bottom", end: "bottom top", scrub: 1 },
          },
        );
      });

      for (const kind of Object.keys(FROM)) {
        const els = gsap.utils.toArray<HTMLElement>(`[data-reveal="${kind}"]`, root);
        if (!els.length) continue;
        gsap.set(els, FROM[kind]);
        ScrollTrigger.batch(els, {
          start: "top 90%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              x: 0,
              y: 0,
              scale: 1,
              rotation: 0,
              autoAlpha: 1,
              duration: DUR[kind],
              ease: EASE[kind],
              stagger: kind === "drop" ? 0.12 : 0.08,
              overwrite: true,
              clearProps: "transform,opacity,visibility",
            }),
        });
      }
    },
    { scope },
  );
}

export function RevealSection({
  children,
  className,
  id,
  style,
  "aria-labelledby": labelledBy,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
  style?: React.CSSProperties;
  "aria-labelledby"?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  return (
    <section ref={ref} id={id} className={className} style={style} aria-labelledby={labelledBy}>
      {children}
    </section>
  );
}
