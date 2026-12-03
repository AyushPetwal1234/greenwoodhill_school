"use client";

import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { testimonials } from "@/content/school";
import { prefersReducedMotion } from "@/lib/gsap";
import Placeholder from "@/components/shared/Placeholder";
import { Label, useRise } from "./ui";
import Ambient from "./Ambient";


const EASE = [0.16, 1, 0.3, 1] as const;
const DUR = 8000;

/** Slow crossfading serif quotes from parents (placeholders, marked, until the school supplies them). */
export default function Testimonials() {
  const ref = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useRise(ref);

  useEffect(() => {
    if (hold || prefersReducedMotion()) return;
    const t = window.setTimeout(() => setI((n) => (n + 1) % testimonials.length), DUR);
    return () => window.clearTimeout(t);
  }, [i, hold]);

  const q = testimonials[i];
  return (
    <section ref={ref} className="a-quotes a-has-amb" data-a-theme="dark" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <Ambient tone="dark" sweep />
      <div className="a-quotes__glow" aria-hidden />
      <div className="a-wrap a-quotes__in">
        <Label n="12" tone="light">
          In parents&rsquo; words
        </Label>
        <div className="a-quotes__stage" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.figure
              key={i}
              className="a-quote"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 1.4, ease: EASE }}
            >
              <span className="a-quote__mark" aria-hidden>
                &ldquo;
              </span>
              <blockquote className="a-quote__t">{q.quote}</blockquote>
              <figcaption className="a-quote__by">
                <b>{q.by}</b>
                <span className="a-mono">{q.cls}</span>
                <Placeholder status={q.status} />
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>
        <div className="a-quotes__nav">
          {testimonials.map((t, k) => (
            <button key={k} type="button" className={clsx("a-quotes__dot", k === i && "is-on")} onClick={() => setI(k)} aria-label={t.status === "real" ? `Quote from ${t.by}` : `Parent quote ${k + 1}`} aria-pressed={k === i}>
              <span className="a-quotes__fill" style={{ animationDuration: `${DUR}ms`, animationPlayState: hold ? "paused" : "running" }} key={k === i ? `on-${i}` : "off"} />
              <span className="a-mono">{t.status === "real" ? t.by.replace("Parents of ", "") : `Parent ${k + 1}`}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
