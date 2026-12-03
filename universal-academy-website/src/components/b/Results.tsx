"use client";

import { useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Placeholder from "@/components/shared/Placeholder";
import { results } from "@/content/school";
import { useReveal } from "./Reveal";
import { Btn } from "./Magnetic";
import { IArrowR } from "./icons";

type Cls = "X" | "XII";
const EXAM: Record<Cls, string> = { X: "ICSE", XII: "ISC" };
/** Sessions shown as empty cards until the school publishes its board results. */
const SESSIONS = ["2023–24", "2024–25", "2025–26"];
const BTN_HREF: Record<string, string> = {
  "View Results": "#results",
  "Previous Results": "#results",
  "Meet Our Toppers": "#results",
  "Academic Achievements": "#achievements",
};

/** Ring gauge that fills to the pass rate when it comes into view. */
function Ring({ pct, id }: { pct: number; id: string }) {
  return (
    <svg viewBox="0 0 120 120" className="rb-ring" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFC93C" />
          <stop offset="100%" stopColor="#EF6136" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(251,252,248,0.1)" strokeWidth="9" />
      <motion.circle
        cx="60"
        cy="60"
        r="50"
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth="9"
        strokeLinecap="round"
        transform="rotate(-90 60 60)"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: pct / 100 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

export default function Results() {
  const root = useRef<HTMLElement>(null);
  const [cls, setCls] = useState<Cls>("XII");
  useReveal(root);

  const rows = results.rows.filter((r) => r.cls === cls);
  const real = results.glance.filter((g) => g.status === "real");
  const soon = results.glance.filter((g) => g.status !== "real");
  const published = results.rows.length > 0;
  const ticker = [
    ...results.rows.map((r) => ({ k: `${EXAM[r.cls]} Class ${r.cls} · ${r.year}`, v: `${r.pct}%` })),
    ...results.glance.map((g) => ({ k: g.label, v: g.status === "real" ? g.value : g.value === "—" ? "to come" : `${g.value} (to confirm)` })),
  ];

  return (
    <section ref={root} id="results" className="b-panel b-grain g-ink text-white" aria-labelledby="b-res-title">
      <div className="b-mesh" data-drift aria-hidden style={{ "--m1": "rgba(242,193,78,.1)", "--m2": "rgba(1,131,73,.35)", "--m3": "rgba(223,233,226,.08)" } as React.CSSProperties} />
      <div className="b-wrap py-[clamp(64px,8vw,180px)]">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="b-eyebrow" data-reveal="up">
              Results at a glance
            </p>
            <h2 id="b-res-title" className="b-h2 mt-5" data-split>
              Straight from the board.
            </h2>
          </div>
          <p className="b-lead opacity-80 lg:col-span-5" data-reveal="up">
            {published
              ? "ICSE (Class X) and ISC (Class XII) results, session by session. Pick a class."
              : "ICSE (Class X) and ISC (Class XII) results, session by session, once the school shares them. Pick a class."}
          </p>
        </div>

        {/* Split-flap ticker of every published session and headline figure */}
        <div className="rb-ticker mt-10" aria-hidden>
          <div className="rb-ticker-row">
            {[0, 1].map((k) => (
              <span key={k} className="flex">
                {ticker.map((t) => (
                  <span key={t.k} className="rb-flap">
                    {t.k} <b>{t.v}</b> ✶
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Class toggle + session rings */}
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <LayoutGroup id="b-rb">
                <div className="rb-toggle" role="group" aria-label="Choose class">
                  {(["X", "XII"] as Cls[]).map((c) => (
                    <button key={c} type="button" aria-pressed={cls === c} onClick={() => setCls(c)}>
                      {cls === c && <motion.span layoutId="b-rb-pill" className="rb-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                      <span className="relative">Class {c}</span>
                    </button>
                  ))}
                </div>
              </LayoutGroup>
              <p className="b-mono text-[12px] uppercase tracking-[0.12em] opacity-60">Pass rate · passed / registered</p>
            </div>
            <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <AnimatePresence mode="popLayout" initial={false}>
                {!rows.length &&
                  SESSIONS.map((year, i) => (
                    <motion.li
                      key={cls + year}
                      className="rb-card text-center"
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -30 }}
                      transition={{ type: "spring", stiffness: 220, damping: 24, delay: i * 0.07 }}
                    >
                      <p className="b-mono text-[12px] uppercase tracking-[0.14em] text-[var(--mint)]">{year}</p>
                      <div className="relative mt-4">
                        <Ring pct={0} id={`rbg-${cls}-${i}`} />
                        <div className="absolute inset-0 grid place-items-center">
                          <div>
                            <p className="b-display text-[clamp(26px,2.2vw,48px)] text-white">—</p>
                            <Placeholder status="placeholder" label="To come" className="mt-1" />
                          </div>
                        </div>
                      </div>
                      <p className="mt-4 text-[14px] opacity-75">
                        {EXAM[cls]} · Class {cls}
                      </p>
                    </motion.li>
                  ))}
                {rows.map((r, i) => (
                  <motion.li
                    key={r.cls + r.year}
                    className="rb-card text-center"
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -30 }}
                    transition={{ type: "spring", stiffness: 220, damping: 24, delay: i * 0.07 }}
                  >
                    <p className="b-mono text-[12px] uppercase tracking-[0.14em] text-[var(--mint)]">{r.year}</p>
                    <div className="relative mt-4">
                      <Ring pct={r.pct} id={`rbg-${r.cls}-${i}`} />
                      <div className="absolute inset-0 grid place-items-center">
                        <div>
                          <p className="b-display text-[clamp(26px,2.2vw,48px)] text-white">{r.pct}%</p>
                          <p className="b-mono mt-1 text-[12px] opacity-70">
                            {r.passed}/{r.registered}
                          </p>
                        </div>
                      </div>
                    </div>
                    <p className="mt-4 text-[14px] opacity-75">
                      {EXAM[r.cls]} · Class {r.cls}
                    </p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>

          {/* Headline numbers + what's coming */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            {real.map((g) => (
              <div key={g.label} className="rb-card flex items-center justify-between gap-4 py-5" data-reveal="up">
                <div>
                  <p className="b-mono text-[11px] uppercase tracking-[0.12em] text-[var(--mint)]">{g.label}</p>
                  <p className="mt-1 text-[14px] opacity-70">{g.note}</p>
                </div>
                <p className="b-display text-[clamp(28px,2.4vw,52px)] text-[var(--sun)]">{g.value}</p>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-3">
              {soon.map((g) => (
                <div key={g.label} className="rb-soon" data-reveal="up">
                  <p className="text-[14px] font-semibold leading-snug">{g.label}</p>
                  {g.value !== "—" && <p className="b-display mt-1 text-[clamp(22px,1.8vw,32px)] text-[var(--sun)]">{g.value}</p>}
                  <Placeholder status={g.status} className="mt-3" label={g.value === "—" ? "Coming soon" : undefined} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap gap-3" data-reveal="up">
          {results.buttons.map((b, i) => (
            <Btn key={b} href={BTN_HREF[b] ?? "#results"} variant={i === 0 ? "sun" : "ink"}>
              {b} {i === 0 && <IArrowR size={18} />}
            </Btn>
          ))}
        </div>
      </div>
    </section>
  );
}
