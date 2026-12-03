"use client";

import Image from "next/image";
import clsx from "clsx";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { img } from "@/content/media";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { dayBoarding, school, transport } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import Icon from "./Icons";
import { Btn, Label, useRise } from "./ui";
import Ambient from "./Ambient";


type Art = "study" | "thali" | "sport" | "care" | "bus" | "safety" | "arts";
const ICON: Record<Art, string> = { care: "sun", bus: "bus", safety: "lock", sport: "ball", arts: "sound", study: "book", thali: "meal" };
/** Which drawing suits a card, read from its words (order matters: the first match wins). */
const ART_RULES: [RegExp, Art][] = [
  [/timing|bell|hours|am|pm/, "care"],
  [/bus|transport|route|gps/, "bus"],
  [/safe|cctv|camera|security|guard/, "safety"],
  [/sport|cricket|basketball|fencing|skating|taekwondo|football/, "sport"],
  [/arts?|music|dance|craft|debate|activit/, "arts"],
  [/librar|lab|book|study|homework/, "study"],
  [/meal|lunch|food|snack|tiffin/, "thali"],
];
const ART_ORDER: Art[] = ["care", "bus", "safety", "sport", "arts", "study"];
/** One flat-illustration family for all six cards: mixing photos with drawings in one grid looked uneven,
    so every card is drawn. Never the same drawing twice. */
const CARDS: { photo?: string; art: Art }[] = (() => {
  const used = new Set<Art>();
  return dayBoarding.features.map((f) => {
    const words = `${f.title} ${f.body}`.toLowerCase();
    let art = ART_RULES.find(([re, a]) => re.test(words) && !used.has(a))?.[1];
    art ??= ART_ORDER.find((a) => !used.has(a)) ?? "study";
    used.add(art);
    return { art };
  });
})();
const ART: Record<Art, () => React.JSX.Element> = { study: Study, thali: Thali, sport: Sport, care: Care, bus: Bus, safety: Safety, arts: Arts };
/** The sun arc runs through the day in clock order, so only clock times sit on it (summer and winter together). */
const toMin = (t: string) => {
  const m = t.match(/(\d{1,2}):(\d{2})\s*([AP])M/i);
  return m ? ((Number(m[1]) % 12) + (m[3].toUpperCase() === "P" ? 12 : 0)) * 60 + Number(m[2]) : NaN;
};
const SCHEDULE = dayBoarding.schedule
  .filter((s) => !Number.isNaN(toMin(s.time)))
  .sort((a, b) => toMin(a.time) - toMin(b.time))
  .map((s) => {
    // "School begins (summer, April – October)" → "School begins", "summer"
    const m = s.activity.match(/^(.*?)\s*\(([^,)]+)[^)]*\)\s*$/);
    return { time: s.time, activity: m ? m[1] : s.activity, note: m ? m[2] : "" };
  });
const TBC = dayBoarding.schedule.some((s) => /tbc|to come|confirm/i.test(s.time));
const short = (months: string) => months.replace(/([A-Z][a-z]{2})[a-z]*/g, "$1").replace(/\s*–\s*/, "–");
const CX = 500;
const RX = 430;
const RY = 230;
const BASE = 270;
const sunAt = (t: number) => {
  const a = Math.PI * (1 - t);
  return { x: CX + RX * Math.cos(a), y: BASE - RY * Math.sin(a) };
};
const MID = sunAt(0.5);
const SLOTS = SCHEDULE.map((_, i, arr) => 0.1 + (0.8 * i) / Math.max(1, arr.length - 1));

export default function DayBoarding() {
  const ref = useRef<HTMLElement>(null);
  const sun = useRef<SVGGElement>(null);
  const forms = useForms();
  const [busOpen, setBusOpen] = useState(false);
  useRise(ref);

  useGSAP(
    () => {
      const place = (t: number) => {
        const p = sunAt(t);
        sun.current?.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      };
      if (prefersReducedMotion()) {
        place(0.5);
        return;
      }
      const o = { t: 0.02 };
      place(o.t);
      const tl = gsap.timeline({
        scrollTrigger: { trigger: ".a-arc", start: "top 75%", end: "bottom 35%", scrub: 0.8 },
      });
      tl.to(o, { t: 0.98, ease: "none", duration: 1, onUpdate: () => place(o.t) }, 0)
        .fromTo(".a-arc__path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", duration: 1 }, 0)
        .fromTo(".a-arc__dusk", { opacity: 0 }, { opacity: 1, ease: "none", duration: 1 }, 0);
      SLOTS.forEach((s, i) => {
        tl.fromTo(`.a-arc__slot--${i}`, { autoAlpha: 0.25, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.08 }, Math.max(0, s - 0.06));
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="day-boarding" className="a-db a-has-amb" data-a-theme="light">
      <Ambient tone="warm" hills hillColors={["#EADCC8", "#DCE4DA"]} />
      <div className="a-wrap">
        <div className="a-db__head">
          <div>
            <Label n="10">School day · {dayBoarding.classes}</Label>
            <h2 className="a-h2" data-rise>
              A full day, <em>first bell to last bus.</em>
            </h2>
          </div>
          <p className="a-lede" data-rise>
            {dayBoarding.intro}
          </p>
        </div>

        <div className="a-arc">
          <div className="a-arc__box">
          <svg viewBox="0 0 1000 300" className="a-arc__svg" aria-hidden>
            <defs>
              <linearGradient id="a-arc-dawn" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FCE7CF" />
                <stop offset="1" stopColor="#EEF3EF" />
              </linearGradient>
              <linearGradient id="a-arc-dusk" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#C9C3DC" />
                <stop offset="1" stopColor="#F4DCCB" />
              </linearGradient>
              <radialGradient id="a-arc-sun">
                <stop offset="0" stopColor="#F2A65A" stopOpacity=".55" />
                <stop offset="1" stopColor="#F2A65A" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="1000" height="300" rx="28" fill="url(#a-arc-dawn)" />
            <rect width="1000" height="300" rx="28" fill="url(#a-arc-dusk)" className="a-arc__dusk" opacity="0" />
            <path d={`M${CX - RX} ${BASE} A ${RX} ${RY} 0 0 1 ${CX + RX} ${BASE}`} className="a-arc__guide" />
            <path d={`M${CX - RX} ${BASE} A ${RX} ${RY} 0 0 1 ${CX + RX} ${BASE}`} className="a-arc__path" pathLength={1} />
            <path d="M0 270 C120 240 200 262 300 250 C420 236 470 262 600 246 C720 232 800 258 1000 240 L1000 300 L0 300 Z" fill="#173F30" opacity=".12" />
            <line x1="40" x2="960" y1={BASE} y2={BASE} className="a-arc__horizon" />
            {SLOTS.map((s, i) => {
              const x = CX - RX + 2 * RX * s;
              return <line key={i} x1={x} x2={x} y1={BASE - 8} y2={BASE + 8} className="a-arc__tick" />;
            })}
            <g ref={sun} transform={`translate(${MID.x} ${MID.y})`}>
              <circle r="46" fill="url(#a-arc-sun)" />
              <circle r="15" fill="#F2A65A" />
            </g>
          </svg>
          <ol className="a-arc__slots">
            {SCHEDULE.map((s, i) => (
              <li key={s.time + s.activity} className={`a-arc__slot a-arc__slot--${i}`} style={{ left: `${((CX - RX + 2 * RX * SLOTS[i]) / 1000) * 100}%` }}>
                <span className="a-mono">
                  {s.time}
                  {s.note && ` · ${s.note}`}
                </span>
                <b>{s.activity}</b>
              </li>
            ))}
          </ol>
          </div>
          <div className="a-arc__badge">
            {TBC ? (
              <Placeholder status="placeholder" label="Timings to come from the school" />
            ) : (
              <p className="a-mono">
                Summer {short(school.timings.summer.months)} · Winter {short(school.timings.winter.months)}
              </p>
            )}
          </div>
        </div>

        <ul className="a-db__features">
          {dayBoarding.features.map((f, i) => {
            const card = CARDS[i];
            const m = card.photo ? img(card.photo) : null;
            return (
              <li key={f.title} className={clsx("a-dbc", !m && `is-art is-${card.art}`)} data-rise>
                <div className="a-dbc__media">
                  {m ? <Image src={m.src} alt={m.alt} fill sizes="(max-width: 640px) 92vw, (max-width: 1023px) 46vw, 30vw" /> : <DrawnArt kind={card.art} />}
                </div>
                <span className="a-dbc__i">
                  <Icon name={ICON[card.art]} size={18} />
                </span>
                <div className="a-dbc__txt">
                  <h3 className="a-dbc__t">{f.title}</h3>
                  <p className="a-dbc__p">{f.body}</p>
                  {card.art === "bus" && (
                    <button
                      type="button"
                      className={clsx("a-dbc__more", busOpen && "is-on")}
                      aria-expanded={busOpen}
                      aria-controls="a-bus-detail"
                      onClick={() => {
                        setBusOpen((o) => !o);
                        if (!busOpen) window.setTimeout(() => document.getElementById("a-bus-detail")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" }), 380);
                      }}
                    >
                      Bus safety &amp; fees <span aria-hidden>{busOpen ? "−" : "+"}</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <AnimatePresence initial={false}>
          {busOpen && (
            <motion.div
              id="a-bus-detail"
              className="a-bus"
              role="region"
              aria-label="School transport: safety and fees"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="a-bus__in">
                <div className="a-bus__head">
                  <p className="a-mono a-bus__k">
                    <Icon name="bus" size={15} /> School transport
                  </p>
                  <p className="a-bus__intro">{transport.intro}</p>
                  <div className="a-bus__fee">
                    <p className="a-mono">Bus fee</p>
                    <p className="a-bus__fee-v">{transport.fee}</p>
                    <p className="a-bus__fee-n">{transport.feeNote}</p>
                    <Placeholder status={transport.feeStatus} />
                  </div>
                </div>
                <ul className="a-bus__list">
                  {transport.safety.map((t, i) => (
                    <li key={t}>
                      <span className="a-bus__n a-mono">{String(i + 1).padStart(2, "0")}</span>
                      {t}
                    </li>
                  ))}
                </ul>
                <button type="button" className="a-bus__close" onClick={() => setBusOpen(false)} aria-label="Close transport details">
                  <Icon name="close" size={18} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="a-db__ctas" data-rise>
          <Btn variant="ghost" href="#day-boarding" icon="arrowUR">
            {dayBoarding.buttons[0]}
          </Btn>
          <Btn variant="ghost" href="#day-boarding" icon="arrowUR">
            {dayBoarding.buttons[1]}
          </Btn>
          <Btn variant="ghost" href="#day-boarding" icon="download">
            {dayBoarding.buttons[2]}
          </Btn>
          <Btn variant="primary" onClick={() => forms.open("dayboarding")}>
            {dayBoarding.buttons[3]}
          </Btn>
        </div>
      </div>
    </section>
  );
}

/** A drawn thali on a warm gradient. Only used if a card is about food (Greenwood's school day has none). */
function Thali() {
  return (
    <svg viewBox="0 0 400 300" className="a-art" aria-hidden>
      <defs>
        <radialGradient id="a-thali-bg" cx="50%" cy="40%" r="75%">
          <stop offset="0" stopColor="#FBD9A8" />
          <stop offset="1" stopColor="#EF8F4E" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill="url(#a-thali-bg)" />
      <g className="a-art__steam" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round">
        <path d="M170 70c-10-14 10-22 0-38" />
        <path d="M200 64c-10-14 10-22 0-38" />
        <path d="M230 70c-10-14 10-22 0-38" />
      </g>
      <g className="a-art__float">
        <ellipse cx="200" cy="168" rx="128" ry="74" fill="#C9CED1" />
        <ellipse cx="200" cy="162" rx="120" ry="68" fill="#E9ECEE" />
        <ellipse cx="200" cy="162" rx="104" ry="58" fill="#DCE1E4" />
        <ellipse cx="148" cy="146" rx="30" ry="17" fill="#B9BFC3" />
        <ellipse cx="148" cy="143" rx="25" ry="13" fill="#E3A93B" />
        <ellipse cx="206" cy="132" rx="30" ry="17" fill="#B9BFC3" />
        <ellipse cx="206" cy="129" rx="25" ry="13" fill="#F4F1E8" />
        <ellipse cx="262" cy="148" rx="30" ry="17" fill="#B9BFC3" />
        <ellipse cx="262" cy="145" rx="25" ry="13" fill="#7FA34A" />
        <ellipse cx="176" cy="190" rx="40" ry="20" fill="#E8C68E" />
        <ellipse cx="176" cy="188" rx="34" ry="16" fill="#F3D9A6" />
        <circle cx="238" cy="190" r="14" fill="#F7F5EE" />
        <circle cx="252" cy="196" r="12" fill="#F7F5EE" />
        <circle cx="232" cy="200" r="11" fill="#EFEBE0" />
      </g>
    </svg>
  );
}

/** A drawn school bus on the road home. */
function Bus() {
  return (
    <svg viewBox="0 0 400 300" className="a-art" aria-hidden>
      <defs>
        <linearGradient id="a-bus-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#BFD3DA" />
          <stop offset="1" stopColor="#EEF3EF" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#a-bus-bg)" />
      <path d="M0 190 L60 150 L120 176 L190 130 L260 168 L330 136 L400 170 L400 300 L0 300Z" fill="#9DB7C0" opacity=".7" />
      <path d="M0 214 L80 186 L170 208 L250 182 L330 204 L400 190 L400 300 L0 300Z" fill="#7FA387" opacity=".8" />
      <rect y="232" width="400" height="68" fill="#5B6660" />
      <g className="a-art__road" stroke="#F4F1E8" strokeWidth="4" strokeDasharray="22 18">
        <path d="M-40 266 H440" />
      </g>
      <g className="a-art__bob">
        <rect x="110" y="150" width="190" height="84" rx="14" fill="#F2B632" />
        <rect x="110" y="196" width="190" height="10" fill="#173F30" opacity=".85" />
        <rect x="270" y="160" width="26" height="34" rx="4" fill="#34495A" />
        {[0, 1, 2, 3, 4].map((k) => (
          <rect key={k} x={122 + k * 29} y="160" width="22" height="26" rx="4" fill="#34495A" />
        ))}
        <circle cx="152" cy="236" r="15" fill="#222" />
        <circle cx="152" cy="236" r="6" fill="#999" />
        <circle cx="262" cy="236" r="15" fill="#222" />
        <circle cx="262" cy="236" r="6" fill="#999" />
        <rect x="292" y="210" width="10" height="8" rx="2" fill="#FFF1B8" />
      </g>
    </svg>
  );
}

/** Arts & activities: an easel with a painting, a brush and music notes. */
function Arts() {
  return (
    <svg viewBox="0 0 400 300" className="a-art" aria-hidden>
      <defs>
        <radialGradient id="a-arts-bg" cx="45%" cy="35%" r="80%">
          <stop offset="0" stopColor="#F6E3F0" />
          <stop offset="1" stopColor="#C9A6C8" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill="url(#a-arts-bg)" />
      <rect y="232" width="400" height="68" fill="#B98B5E" />
      <rect y="232" width="400" height="8" fill="#A47A50" />
      <g stroke="#8A5A3C" strokeWidth="8" strokeLinecap="round">
        <path d="M150 238 L196 70" />
        <path d="M262 238 L216 70" />
        <path d="M206 120 L206 238" />
      </g>
      <g className="a-art__float">
        <rect x="140" y="88" width="132" height="100" rx="4" fill="#FFFDF6" stroke="#8A5A3C" strokeWidth="5" />
        <path d="M150 176 L186 136 L206 156 L230 124 L262 176 Z" fill="#7FA34A" />
        <circle cx="244" cy="110" r="10" fill="#F2B632" />
        <path d="M150 176 L186 136 L206 156 L230 124 L262 176" fill="none" stroke="#2E6B4F" strokeWidth="3" strokeLinejoin="round" />
      </g>
      <g transform="rotate(28 300 200)">
        <rect x="292" y="150" width="10" height="70" rx="4" fill="#EF6136" />
        <rect x="292" y="140" width="10" height="14" fill="#C9CED1" />
        <path d="M292 140 q5 -22 10 0 z" fill="#173F30" />
      </g>
      <g fill="#173F30" className="a-art__float">
        <circle cx="86" cy="118" r="9" />
        <path d="M93 118 V 74 l24 -8 v10 l-18 6" stroke="#173F30" strokeWidth="5" fill="none" strokeLinejoin="round" />
        <circle cx="70" cy="176" r="8" />
        <path d="M76 176 V 140" stroke="#173F30" strokeWidth="5" />
      </g>
    </svg>
  );
}

function DrawnArt({ kind }: { kind: Art }) {
  const A = ART[kind];
  return <A />;
}

/** Guided study: an open book and pencil under a desk lamp. */
function Study() {
  return (
    <svg viewBox="0 0 400 300" className="a-art" aria-hidden>
      <defs>
        <radialGradient id="a-study-bg" cx="60%" cy="30%" r="80%">
          <stop offset="0" stopColor="#E4F0E2" />
          <stop offset="1" stopColor="#8FB89A" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill="url(#a-study-bg)" />
      <path className="a-art__glow" d="M286 92 L222 214 H372 Z" fill="#FFF6D8" opacity=".55" />
      <rect y="214" width="400" height="86" fill="#B98B5E" />
      <rect y="214" width="400" height="8" fill="#A47A50" />
      <g className="a-art__float">
        <path d="M200 206 C 168 190, 120 188, 84 198 V 140 C 120 130, 168 132, 200 150 Z" fill="#FFFDF6" />
        <path d="M200 206 C 232 190, 280 188, 316 198 V 140 C 280 130, 232 132, 200 150 Z" fill="#F4EEDD" />
        <path d="M200 150 V 206" stroke="#D9CFB6" strokeWidth="2" />
        {[0, 1, 2, 3].map((k) => (
          <path key={k} d={`M104 ${154 + k * 11}c26-5 52-4 80 4M216 ${158 + k * 11}c28-8 56-9 82-4`} stroke="#C9C1AA" strokeWidth="2" fill="none" strokeLinecap="round" />
        ))}
      </g>
      <g>
        <rect x="320" y="206" width="56" height="10" rx="5" fill="#173F30" />
        <path d="M348 206 L 330 120 L 300 92" stroke="#173F30" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M268 84 l40 -14 l-6 36 z" fill="#2E6B4F" />
      </g>
      <g transform="rotate(-24 70 200)">
        <rect x="40" y="194" width="74" height="10" rx="2" fill="#F2B632" />
        <path d="M114 194 l14 5 l-14 5 z" fill="#F3D9A6" />
        <rect x="34" y="194" width="8" height="10" rx="2" fill="#EF6136" />
      </g>
    </svg>
  );
}

/** Sport & activities: a football flying into the goal on a green field. */
function Sport() {
  return (
    <svg viewBox="0 0 400 300" className="a-art" aria-hidden>
      <defs>
        <linearGradient id="a-sport-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CFE6F0" />
          <stop offset="1" stopColor="#F2EBD9" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#a-sport-bg)" />
      <path d="M0 170 L70 140 L140 160 L220 126 L300 154 L400 132 V300 H0Z" fill="#A9C7B4" opacity=".7" />
      <rect y="196" width="400" height="104" fill="#7FA34A" />
      <path d="M0 236 H400" stroke="#9DBE66" strokeWidth="18" />
      <g fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinejoin="round">
        <path d="M232 204 V 112 H 368 V 204" />
      </g>
      <g stroke="#FFFFFF" strokeOpacity=".55" strokeWidth="1.5">
        {[0, 1, 2, 3, 4, 5, 6].map((k) => <path key={k} d={`M${246 + k * 17} 116 V 204`} />)}
        {[0, 1, 2, 3, 4].map((k) => <path key={`h${k}`} d={`M236 ${128 + k * 16} H 364`} />)}
      </g>
      <path d="M70 196 C 110 120, 160 110, 190 140" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="6 10" fill="none" strokeLinecap="round" />
      <g className="a-art__kick">
        <circle cx="200" cy="150" r="24" fill="#FFFFFF" />
        <path d="M200 140 l10 7 -4 11 h-12 l-4 -11 z" fill="#223" />
        <path d="M200 126 v6 M178 146 l6 2 M222 146 l-6 2 M186 170 l4 -5 M214 170 l-4 -5" stroke="#223" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** School timings: a classroom clock, with a school bag waiting on the bench. */
function Care() {
  return (
    <svg viewBox="0 0 400 300" className="a-art" aria-hidden>
      <defs>
        <radialGradient id="a-care-bg" cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor="#FBE9DA" />
          <stop offset="1" stopColor="#E7B9A0" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill="url(#a-care-bg)" />
      <rect x="250" y="56" width="104" height="120" rx="52" fill="#CFE6F0" />
      <path d="M302 56 V 176 M250 118 H 354" stroke="#FBE9DA" strokeWidth="6" />
      <g>
        <circle cx="140" cy="116" r="64" fill="#FFFDF6" stroke="#173F30" strokeWidth="8" />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <circle key={i} cx={(140 + Math.sin(a) * 48).toFixed(2)} cy={(116 - Math.cos(a) * 48).toFixed(2)} r={i % 3 ? 2.5 : 4} fill="#173F30" />;
        })}
        <path d="M140 116 L 164 130" stroke="#173F30" strokeWidth="6" strokeLinecap="round" />
        <path className="a-art__hand" d="M140 116 L 140 76" stroke="#EF6136" strokeWidth="4" strokeLinecap="round" />
        <circle cx="140" cy="116" r="6" fill="#EF6136" />
      </g>
      <rect y="232" width="400" height="68" fill="#C98F6B" />
      <rect x="60" y="214" width="300" height="18" rx="4" fill="#8A5A3C" />
      <g className="a-art__float">
        <rect x="236" y="166" width="62" height="50" rx="12" fill="#2E6B4F" />
        <rect x="244" y="186" width="46" height="22" rx="6" fill="#3E8562" />
        <path d="M250 166 c0 -18 34 -18 34 0" stroke="#173F30" strokeWidth="5" fill="none" />
      </g>
    </svg>
  );
}

/** Safety: the school gate with a shield-and-tick. */
function Safety() {
  return (
    <svg viewBox="0 0 400 300" className="a-art" aria-hidden>
      <defs>
        <linearGradient id="a-safe-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E3EFEA" />
          <stop offset="1" stopColor="#A9CFC1" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#a-safe-bg)" />
      <path d="M0 200 L90 170 L180 190 L270 160 L400 186 V300 H0Z" fill="#8FB89A" opacity=".6" />
      <rect y="226" width="400" height="74" fill="#D8CBB0" />
      <rect x="92" y="96" width="34" height="132" fill="#B6533A" />
      <rect x="274" y="96" width="34" height="132" fill="#B6533A" />
      <rect x="86" y="88" width="46" height="12" rx="2" fill="#F4F1E8" />
      <rect x="268" y="88" width="46" height="12" rx="2" fill="#F4F1E8" />
      <path d="M126 112 C 160 64, 240 64, 274 112" stroke="#173F30" strokeWidth="6" fill="none" />
      {Array.from({ length: 10 }).map((_, k) => (
        <rect key={k} x={134 + k * 14} y={(118 - 30 * Math.sin((Math.PI * (k + 0.5)) / 10)).toFixed(2)} width="5" height={(110 + 30 * Math.sin((Math.PI * (k + 0.5)) / 10)).toFixed(2)} rx="2" fill="#173F30" />
      ))}
      <rect x="126" y="160" width="148" height="6" fill="#173F30" />
      <g className="a-art__float">
        <path d="M200 126 c18 8 30 8 38 5 v24 c0 21 -18 34 -38 42 c-20 -8 -38 -21 -38 -42 v-24 c8 3 20 3 38 -5z" fill="#F2B632" stroke="#FFFDF6" strokeWidth="4" />
        <path d="M186 160 l10 10 l20 -22" stroke="#173F30" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
