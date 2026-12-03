"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { thisWeek } from "@/content/school";
import { img } from "@/content/media";
import { IArrowL, IArrowR, IArrowUp } from "./icons";

type Ep = { week: number; range: string; highlights: string[]; image: string; current?: boolean };

/** Oldest → newest, so the ruler reads like a timeline; this week sits at the right end. */
const EPS: Ep[] = [
  ...[...thisWeek.archive].reverse(),
  {
    week: thisWeek.week,
    range: thisWeek.range.replace(/\s*\d{4}$/, ""),
    highlights: thisWeek.days.slice(0, 3).map((d) => d.title),
    image: "kg-hands",
    current: true,
  },
];
const N = EPS.length;
const PAD = 3; // extra ruler cells either side

export default function Archive() {
  const view = useRef<HTMLDivElement>(null);
  const [vw, setVw] = useState(0);
  const [card, setCard] = useState(360);
  const [active, setActive] = useState(N - 1);
  const activeRef = useRef(N - 1);
  const geo = useRef({ vw: 0, card: 360 });
  const x = useMotionValue(0);

  const gap = 28;
  const step = card + gap;
  const xFor = (i: number) => vw / 2 - card / 2 - i * step;
  const indexFor = (v: number) => Math.max(0, Math.min(N - 1, Math.round((vw / 2 - card / 2 - v) / step)));

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      const c = w < 640 ? Math.min(280, w - 80) : w < 1024 ? 320 : w < 1800 ? 380 : Math.round(Math.min(520, w * 0.2));
      geo.current = { vw: w, card: c };
      setVw(w);
      setCard(c);
      x.set(w / 2 - c / 2 - activeRef.current * (c + gap));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [x]);

  useMotionValueEvent(x, "change", (v) => {
    const { vw: w, card: c } = geo.current;
    const i = Math.max(0, Math.min(N - 1, Math.round((w / 2 - c / 2 - v) / (c + gap))));
    if (i !== activeRef.current) {
      activeRef.current = i;
      setActive(i);
    }
  });

  const go = (i: number) => {
    const k = Math.max(0, Math.min(N - 1, i));
    animate(x, xFor(k), { type: "spring", stiffness: 210, damping: 30 });
  };

  const rulerW = (N + PAD * 2) * step;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="b-eyebrow">The archive</p>
          <h3 className="b-display mt-3 text-[clamp(26px,2.8vw,44px)]">Every episode so far</h3>
        </div>
        <div className="flex w-full items-center gap-3 sm:w-auto">
          <label className="sr-only" htmlFor="b-week-select">
            Choose a week
          </label>
          <select id="b-week-select" className="ar-select min-w-0 flex-1 sm:flex-none" value={active} onChange={(e) => go(Number(e.target.value))}>
            {EPS.map((e, i) => (
              <option key={e.week} value={i}>
                Week {e.week} · {e.range}
                {e.current ? " (this week)" : ""}
              </option>
            ))}
          </select>
          <button type="button" className="b-round" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous week">
            <IArrowL size={20} />
          </button>
          <button type="button" className="b-round" onClick={() => go(active + 1)} disabled={active === N - 1} aria-label="Next week">
            <IArrowR size={20} />
          </button>
        </div>
      </div>

      <div
        ref={view}
        className="ar-view -mx-[var(--gutter)]"
        style={{ "--ar-card": `${card}px`, "--ar-gap": `${gap}px`, "--ar-step": `${step}px` } as React.CSSProperties}
      >
        <motion.div
          className="ar-track"
          style={{ x }}
          drag="x"
          dragConstraints={{ left: xFor(N - 1), right: xFor(0) }}
          dragElastic={0.14}
          dragTransition={{
            power: 0.3,
            timeConstant: 240,
            modifyTarget: (t) => xFor(indexFor(t)),
            bounceStiffness: 260,
            bounceDamping: 28,
          }}
          data-cursor="Drag"
        >
          {EPS.map((e, i) => {
            const m = img(e.image);
            return (
              <article key={e.week} className="ar-card" data-active={i === active} aria-current={i === active}>
                <div className="ar-card-in">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image src={m.src} alt={m.alt} fill sizes="380px" className="object-cover" draggable={false} />
                    <span className="b-chip absolute left-3 top-3" style={e.current ? { background: "var(--sun)", borderColor: "transparent" } : undefined}>
                      {e.current ? (
                        <>
                          <span className="b-live" /> Now showing
                        </>
                      ) : (
                        `Episode ${e.week}`
                      )}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="b-display text-[24px]">Week {e.week}</p>
                      <p className="b-mono text-[12px] uppercase tracking-[0.1em] opacity-70">{e.range}</p>
                    </div>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {e.highlights.map((h) => (
                        <li key={h} className="rounded-full bg-[var(--sage)] px-3 py-1 text-[13px] font-medium text-[var(--green-d)]">
                          {h}
                        </li>
                      ))}
                    </ul>
                    {e.current && (
                      <a href="#this-week" className="mt-4 inline-flex min-h-[44px] items-center gap-2 font-bold underline decoration-2 underline-offset-4">
                        <IArrowUp size={16} /> Back to the player
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </motion.div>

        {/* Ruler that moves with the cards */}
        <div className="ar-ruler" aria-hidden>
          <span className="ar-needle" />
          <motion.div className="absolute left-0 top-0 h-full" style={{ x, width: rulerW, marginLeft: -PAD * step }}>
            <div className="ar-ruler-strip" style={{ left: 0, width: rulerW, backgroundPosition: `${card / 2 - 1}px 0` }} />
            {Array.from({ length: N + PAD * 2 }).map((_, k) => {
              const i = k - PAD;
              const e = EPS[i];
              const wk = EPS[0].week + i;
              return (
                <span
                  key={k}
                  className="ar-major"
                  data-active={i === active}
                  style={{ left: k * step + card / 2, opacity: e ? 1 : 0.35 }}
                >
                  <b>W{wk}</b>
                </span>
              );
            })}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
