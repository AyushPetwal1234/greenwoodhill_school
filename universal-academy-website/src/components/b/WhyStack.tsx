"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { school, stats } from "@/content/school";
import { img } from "@/content/media";

const fmt = (v: number) => v.toLocaleString("en-IN");

/** Likova stack: full-height photo panels that slide over each other, a giant number on a gradient wash. */
const PANELS: { n: number; suffix?: string; label: string; line: string; image: string; tint: string; accent: string; chip: string }[] = [
  {
    n: stats.classrooms.value,
    label: "Classrooms",
    line: `In a ${fmt(stats.building.value)} ${stats.building.unit} building, with ${stats.labs.value} labs and a ${fmt(stats.library.value)}-book library.`,
    image: "kg-class-wide",
    tint: "rgba(255, 201, 60, 0.55)",
    accent: "var(--sun)",
    chip: `${stats.labs.value} labs`,
  },
  {
    n: stats.buses.value,
    label: "School buses",
    line: "About 600 students on routes up to 50 km, with live GPS tracking on every bus.",
    image: "bus-fleet",
    tint: "rgba(143, 211, 244, 0.5)",
    accent: "var(--mist)",
    chip: "Live GPS",
  },
  {
    n: stats.cctv.value,
    label: "CCTV cameras",
    line: "Across the campus, with male and female guards checking students at the gate.",
    image: "gate-security",
    tint: "rgba(247, 181, 159, 0.55)",
    accent: "var(--sand)",
    chip: "Gate security",
  },
  {
    n: stats.campus.value,
    label: `${stats.campus.unit[0].toUpperCase()}${stats.campus.unit.slice(1)} at Mothrowala`,
    line: `Teaching ${school.city} since ${school.founded.month} ${school.founded.year}, ${school.grades}, with a ${fmt(stats.cricket.value)} ${stats.cricket.unit} cricket ground.`,
    image: "campus-sportsday",
    tint: "rgba(1, 131, 73, 0.65)",
    accent: "var(--sage)",
    chip: `Since ${school.founded.year}`,
  },
];

export default function WhyStack() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const panels = gsap.utils.toArray<HTMLElement>(".why-panel", root.current);

      panels.forEach((p) => {
        const el = p.querySelector<HTMLElement>("[data-count]");
        if (el) {
          const target = Number(el.dataset.count);
          const o = { v: 0 };
          el.textContent = "0";
          gsap.to(o, {
            v: target,
            duration: 1.6,
            ease: "expo.out",
            onUpdate: () => (el.textContent = String(Math.round(o.v))),
            scrollTrigger: { trigger: p, start: "top 55%", once: true },
          });
        }
        // Slow push-in on the photo while the panel is on screen.
        gsap.fromTo(
          p.querySelector(".why-bg"),
          { scale: 1.14 },
          { scale: 1, ease: "none", scrollTrigger: { trigger: p, start: "top bottom", end: "bottom top", scrub: true } },
        );
      });

      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        panels.slice(0, -1).forEach((p, i) => {
          gsap.to(p.querySelector(".why-inner"), {
            scale: 0.93,
            yPercent: -3,
            ease: "none",
            scrollTrigger: { trigger: panels[i + 1], start: "top bottom", end: "top top", scrub: true },
          });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="why" aria-labelledby="b-why-title" className="relative mt-[clamp(64px,8vw,160px)]">
      <h2 id="b-why-title" className="sr-only">
        Why {school.name}, in four numbers
      </h2>
      {PANELS.map((p, i) => {
        const m = img(p.image);
        return (
          <div key={p.label} className="why-panel" style={{ "--bg": "var(--ink)", "--fg": "var(--chalk)" } as React.CSSProperties}>
            <div className="why-inner relative overflow-hidden" style={{ "--tint": p.tint } as React.CSSProperties}>
              <div className="why-bg">
                {/* Eager: these sit inside scaled sticky layers and must never pop in. */}
                <Image src={m.src} alt={m.alt} fill sizes="100vw" loading="eager" />
              </div>
              <div className="why-wash" aria-hidden />
              <div className="b-wrap relative z-[2] flex min-h-[100svh] flex-col justify-between py-[clamp(28px,4vw,72px)]">
                <div className="flex items-center justify-between gap-4 pt-16 md:pt-20">
                  <p className="b-eyebrow">Why Greenwood</p>
                  <p className="b-mono text-[13px] tracking-[0.12em] opacity-80">
                    0{i + 1} / 0{PANELS.length}
                  </p>
                </div>
                <div className="max-w-[min(100%,980px)]">
                  <span
                    className="b-chip mb-5 border-transparent text-[var(--ink)]"
                    style={{ background: p.accent }}
                  >
                    {p.chip}
                  </span>
                  <p className="why-num" aria-label={`${p.n}${p.suffix ?? ""} ${p.label}`}>
                    <span data-count={p.n} aria-hidden>
                      {p.n}
                    </span>
                    {p.suffix && (
                      <sup aria-hidden style={{ color: p.accent }}>
                        {p.suffix}
                      </sup>
                    )}
                  </p>
                  <p className="b-display mt-2 text-[clamp(26px,2.8vw,56px)]">{p.label}</p>
                  <p className="b-lead mt-3 max-w-[40ch] opacity-90">{p.line}</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
