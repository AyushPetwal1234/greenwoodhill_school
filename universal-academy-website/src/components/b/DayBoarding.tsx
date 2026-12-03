"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import Placeholder from "@/components/shared/Placeholder";
import { dayBoarding, transport } from "@/content/school";
import DayArt, { type ArtKind } from "./DayArt";
import { useReveal } from "./Reveal";
import { Btn } from "./Magnetic";
import { IBus, ICalendar, IChevronDown, IDoc } from "./icons";

/**
 * Every card in this section is drawn (one illustration family, no photos mixed in).
 * Art is picked by keyword so the content in school.ts can change wording, preferring art not yet used in the same
 * list so a run of similar items (two "School begins") still varies; anything unmatched takes an unused fallback.
 */
const ART_BY_WORD: [RegExp, ArtKind][] = [
  [/bus|transport|route|pick-?up/i, "bus"],
  [/\bends?\b|depart|dismiss|home/i, "home"],
  [/\bends?\b|depart/i, "bus"],
  [/safe|cctv|camera|secur|gate|guard/i, "safety"],
  [/bell|assembly|begin|start|arriv|timing|morning/i, "bell"],
  [/break|tiffin|lunch|recess/i, "tiffin"],
  [/sport|cricket|basketball|fencing|skating|taekwondo|game/i, "sport"],
  [/club|activit|music|\bdanc|\barts?\b|craft/i, "clubs"],
  [/care|attendance|parent|ptm|supervis/i, "care"],
  [/lesson|class|study|period|learn|academ|librar|\blabs?\b/i, "study"],
];
const FALLBACK_ART: ArtKind[] = ["bell", "study", "sport", "clubs", "home", "care"];
function artList(texts: string[]): ArtKind[] {
  const used = new Set<ArtKind>();
  return texts.map((t) => {
    const hits = ART_BY_WORD.filter(([re]) => re.test(t)).map(([, a]) => a);
    const a = hits.find((h) => !used.has(h)) ?? FALLBACK_ART.find((f) => !used.has(f)) ?? hits[0] ?? "study";
    used.add(a);
    return a;
  });
}
/** A time that the school has not confirmed yet shows as a badge; real timings show as plain text. */
const isTbc = (t: string) => /tbc|to come|confirm/i.test(t);

const STOP_ART = artList(dayBoarding.schedule.map((s) => s.activity));
const STOPS: { time: string; activity: string; art: ArtKind }[] = dayBoarding.schedule.map((s, i) => ({ ...s, art: STOP_ART[i] }));
const FEATURE_ART = artList(dayBoarding.features.map((f) => f.title));
const BTN_ICONS = [ICalendar, IBus, IDoc, null];

export default function DayBoarding() {
  const root = useRef<HTMLElement>(null);
  const [tpOpen, setTpOpen] = useState(false);
  useReveal(root);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const track = root.current?.querySelector<HTMLElement>(".db-track");
      const sun = root.current?.querySelector<HTMLElement>(".db-sun");
      if (!track || !sun) return;
      const tl = gsap.timeline({
        scrollTrigger: { trigger: track, start: "top 85%", end: "bottom 35%", scrub: 0.8, invalidateOnRefresh: true },
      });
      tl.fromTo(sun, { x: 0 }, { x: () => track.scrollWidth - sun.offsetWidth, ease: "none" }, 0).fromTo(
        sun,
        { rotation: 0 },
        { rotation: 300, ease: "none" },
        0,
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} id="day-boarding" className="b-section b-section--panel" aria-labelledby="b-db-title">
      <span id="admissions" className="absolute -top-24" aria-hidden />
      <div className="b-panel b-grain g-mint py-[clamp(56px,7vw,160px)]">
        <div className="b-mesh" data-drift aria-hidden />
        <div className="b-wrap">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="b-eyebrow" data-reveal="up">
                School day · {dayBoarding.classes}
              </p>
              <h2 id="b-db-title" className="b-h2 mt-5" data-split>
                From the first bell to the last bus.
              </h2>
            </div>
            <p className="b-lead max-w-[46ch] lg:col-span-5" data-reveal="up">
              Summer and winter timings, GPS-tracked buses, a watched gate, and sport, music, dance and art through the week.
            </p>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-3">
            <h3 className="b-display text-[clamp(24px,2.2vw,44px)]">A day at Greenwood</h3>
            {STOPS.some((s) => isTbc(s.time)) && <Placeholder status="placeholder" label="Timings to come from the school" />}
          </div>
          <div className="db-scroll mt-4">
            <div className="db-track">
              <span className="db-line" aria-hidden />
              <span className="db-sun" aria-hidden>
                <svg viewBox="0 0 84 84" className="size-full">
                  <g stroke="var(--sun)" strokeWidth="3" strokeLinecap="round">
                    {Array.from({ length: 10 }).map((_, i) => {
                      const a = (i / 10) * Math.PI * 2;
                      return (
                        <line
                          key={i}
                          x1={(42 + Math.cos(a) * 30).toFixed(2)}
                          y1={(42 + Math.sin(a) * 30).toFixed(2)}
                          x2={(42 + Math.cos(a) * 38).toFixed(2)}
                          y2={(42 + Math.sin(a) * 38).toFixed(2)}
                        />
                      );
                    })}
                  </g>
                  <circle cx="42" cy="42" r="21" fill="var(--sun)" />
                </svg>
              </span>
              <ol className="db-stops">
                {STOPS.map((s, i) => (
                  <li key={`${i}-${s.activity}`} className="dcard db-stop" data-reveal="up">
                    <div className="dcard-art">
                      <DayArt kind={s.art} className="absolute inset-0 size-full" />
                    </div>
                    <div className="dcard-body">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="b-mono text-[11px] uppercase tracking-[0.12em] text-[var(--green)]">Stop {String(i + 1).padStart(2, "0")}</span>
                        {s.time &&
                          (isTbc(s.time) ? (
                            <Placeholder status="placeholder" label={s.time} />
                          ) : (
                            <span className="b-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">{s.time}</span>
                          ))}
                      </span>
                      <span className="dcard-title mt-1">{s.activity}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dayBoarding.features.map((f, i) => (
              <li key={f.title} className="dcard" data-reveal="up">
                <div className="dcard-art">
                  <DayArt kind={FEATURE_ART[i]} className="absolute inset-0 size-full" />
                </div>
                <div className="dcard-body">
                  <span className="dcard-title">{f.title}</span>
                  <span className="mt-1 block text-[14px] leading-snug text-[var(--muted)]">{f.body}</span>
                  {/transport|bus/i.test(f.title) && (
                    <button
                      type="button"
                      className="tp-toggle"
                      aria-expanded={tpOpen}
                      aria-controls="b-transport"
                      onClick={() => setTpOpen((o) => !o)}
                    >
                      Routes, fees &amp; safety <IChevronDown size={15} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Transport detail: a full-width strip under the grid, so the 3 × 2 rows stay balanced. */}
          <AnimatePresence initial={false}>
            {tpOpen && (
              <motion.section
                id="b-transport"
                key="tp"
                aria-label="School transport"
                className="tp-panel mt-4"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="tp-grid">
                  <div>
                    <p className="b-mono flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[var(--green)]">
                      <IBus size={16} /> School transport
                    </p>
                    <p className="mt-3 text-[13px] text-[var(--muted)]">Bus fee</p>
                    <p className="b-display mt-0.5 text-[clamp(26px,2.2vw,38px)] leading-none text-[var(--green-d)]">{transport.fee}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Placeholder status={transport.feeStatus} />
                      <span className="text-[13px] text-[var(--muted)]">{transport.feeNote}</span>
                    </div>
                    <p className="mt-4 text-[15px] leading-relaxed">{transport.intro}</p>
                  </div>
                  <div>
                    <p className="b-mono text-[11px] uppercase tracking-[0.14em] text-[var(--green)]">On every bus</p>
                    <ul className="tp-safety mt-3">
                      {transport.safety.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          <div className="mt-10 flex flex-wrap gap-3" data-reveal="up">
            {dayBoarding.buttons.map((b, i) => {
              const Icon = BTN_ICONS[i];
              return i === dayBoarding.buttons.length - 1 ? (
                <Btn key={b} form="dayboarding" variant="orange">
                  {b}
                </Btn>
              ) : (
                <Btn key={b} href="#day-boarding">
                  {Icon && <Icon size={18} />}
                  {b}
                </Btn>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
