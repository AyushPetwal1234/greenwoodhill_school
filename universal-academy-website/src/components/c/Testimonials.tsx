"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { testimonials, type Status } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { Label } from "./ui";

const MS = 7500;

/** Parent quotes in large italic Cormorant, slow crossfade. Placeholders carry their badge until the school sends real ones. */
export default function Testimonials() {
  const root = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || prefersReducedMotion()) return;
    const t = window.setTimeout(() => setI((x) => (x + 1) % testimonials.length), MS);
    return () => clearTimeout(t);
  }, [i, paused]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(gsap.utils.toArray(".c-tm > *", root.current), {
        y: 30,
        autoAlpha: 0,
        stagger: 0.1,
        duration: 1.3,
        ease: "expo.out",
        scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="c-tm-wrap c-tone--ivory" aria-label="What parents say" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
      <div className="c-tm">
        <Label hi="अभिभावक" en="Parents" tone="ink" />
        <span className="c-tm__mark" aria-hidden>
          “
        </span>
        <div className="c-tm__stage" aria-live="polite">
          {testimonials.map((t, k) => (
            <figure key={`${t.by}-${k}`} className={clsx("c-tm__item", k === i && "is-on")} aria-hidden={k !== i}>
              <blockquote>{t.quote}</blockquote>
              <figcaption>
                <strong>{t.by}</strong> · {t.cls} <Placeholder status={(t as { status?: Status }).status ?? "real"} />
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="c-tm__nav">
          {testimonials.map((t, k) => (
            <button key={`${t.by}-${k}`} type="button" className={clsx("c-tm__dot", k === i && "is-on")} onClick={() => setI(k)} aria-label={`Quote from ${t.by}`} aria-pressed={k === i}>
              <i style={{ animationDuration: `${MS}ms`, animationPlayState: paused ? "paused" : "running" }} key={`${k}-${i}`} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
