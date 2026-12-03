"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Likova-style stacked chapters. On desktop each `.c-chapter` is sticky; the next one slides
 * over it while the previous scales down slightly and darkens. Chapters taller than the
 * viewport stick by their bottom edge, so all of their content is read before they're covered.
 * Phones get normal flow.
 */
export default function Stack({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const chapters = gsap.utils.toArray<HTMLElement>(".c-chapter", root.current);
        const setStick = () => {
          chapters.forEach((c) => {
            c.style.setProperty("--stick", `${Math.min(0, window.innerHeight - c.offsetHeight)}px`);
          });
        };
        setStick();
        ScrollTrigger.addEventListener("refreshInit", setStick);

        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        chapters.forEach((c, i) => {
          const next = chapters[i + 1];
          if (!next || reduce) return;
          const inner = c.querySelector<HTMLElement>(".c-chapter__inner");
          const shade = c.querySelector<HTMLElement>(".c-chapter__shade");
          const tl = gsap.timeline({
            scrollTrigger: { trigger: next, start: "top bottom", end: "top top", scrub: true },
            defaults: { ease: "none" },
          });
          // Transform only. Animating border-radius here re-clipped every photo in the chapter on each
          // scroll frame; Chrome couldn't keep up and dropped tiles (portraits blinking in Leadership).
          if (inner) tl.to(inner, { scale: 0.9, yPercent: c.offsetHeight > window.innerHeight ? 0 : -2, transformOrigin: "50% calc(100% - 50vh)" }, 0);
          if (shade) tl.fromTo(shade, { autoAlpha: 0 }, { autoAlpha: 0.72 }, 0);
        });

        return () => {
          ScrollTrigger.removeEventListener("refreshInit", setStick);
          chapters.forEach((c) => c.style.removeProperty("--stick"));
        };
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="c-stack">
      {children}
    </div>
  );
}

/** One stacked chapter: sticky shell + scalable inner + darkening shade. */
export function Chapter({ id, tone, children, className, label }: { id?: string; tone: "night" | "ivory" | "green" | "graphite"; children: React.ReactNode; className?: string; label: string }) {
  return (
    <section id={id} className={`c-chapter c-tone--${tone} ${className ?? ""}`} aria-label={label}>
      <div className="c-chapter__inner">{children}</div>
      <div className="c-chapter__shade" aria-hidden />
    </section>
  );
}
