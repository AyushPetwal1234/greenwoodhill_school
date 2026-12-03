"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Placeholder from "@/components/shared/Placeholder";
import { achievements, type Achievement } from "@/content/school";
import { img } from "@/content/media";
import { useReveal } from "./Reveal";
import { IStar } from "./icons";

const COLORS: Record<Achievement["category"], string> = {
  Academic: "var(--mist)",
  Sports: "var(--sage)",
  Cultural: "var(--sand)",
  Institutional: "var(--sage)",
  "Inter-school": "var(--mist)",
};
/** Newest first, by the first year of ranges like "2025–26". */
const SORTED = [...achievements].sort((a, b) => parseInt(b.year, 10) - parseInt(a.year, 10));
const CATS = ["All", ...Array.from(new Set(achievements.map((a) => a.category)))] as const;

export default function Achievements() {
  const root = useRef<HTMLElement>(null);
  const [cat, setCat] = useState<string>("All");
  useReveal(root);
  const list = SORTED.filter((a) => cat === "All" || a.category === cat);

  return (
    <section ref={root} id="achievements" className="b-section" aria-labelledby="b-ach-title">
      <span id="academics" className="absolute -top-24" aria-hidden />
      <div className="b-wrap">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="b-eyebrow" data-reveal="up">
              Achievements &amp; excellence
            </p>
            <h2 id="b-ach-title" className="b-h2 mt-5" data-split>
              Wins, big and small.
            </h2>
          </div>
          <LayoutGroup id="b-ach">
            <div className="flex flex-wrap gap-2 lg:col-span-5 lg:justify-end" role="group" aria-label="Filter by category" data-reveal="up">
              {CATS.map((c) => (
                <button key={c} type="button" className="b-filter" aria-pressed={cat === c} onClick={() => setCat(c)}>
                  {cat === c && <motion.span layoutId="b-ach-pill" className="b-filter-pill" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                  <span className="relative z-[1]">{c}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
        </div>

        <motion.ul layout className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((a, i) => {
              const m = a.image ? img(a.image) : null;
              return (
                <motion.li
                  key={a.title}
                  layout
                  initial={{ opacity: 0, y: 30, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8, y: 40 }}
                  transition={{ type: "spring", stiffness: 220, damping: 28, delay: i * 0.05 }}
                >
                  <div className="h-full" data-reveal="drop">
                    <article className="ach-card" style={{ "--c": COLORS[a.category] } as React.CSSProperties}>
                      {m ? (
                        <div className="ach-img">
                          <Image src={m.src} alt={m.alt} fill sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 92vw" />
                          <span className="b-chip absolute left-3 top-3">{a.category}</span>
                        </div>
                      ) : (
                        <div className="ach-img ach-tint grid place-items-center text-[var(--green-d)]">
                          <span className="b-chip absolute left-3 top-3">{a.category}</span>
                          <span className="flex flex-col items-center">
                            <IStar size={30} />
                            <span className="b-display mt-2 text-[64px]">{a.year}</span>
                          </span>
                        </div>
                      )}
                      <div className="flex flex-1 flex-col gap-2 p-5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="b-mono text-[12px] uppercase tracking-[0.12em]">{a.year}</span>
                          <Placeholder status={a.status} />
                        </div>
                        <h3 className="b-display text-[22px] leading-[1.1]">{a.title}</h3>
                        <p className="text-[15px] leading-[1.5] text-[var(--muted)]">{a.body}</p>
                      </div>
                    </article>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      </div>
    </section>
  );
}
