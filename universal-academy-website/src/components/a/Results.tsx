"use client";

import clsx from "clsx";
import { useRef, useState } from "react";
import { results, school } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { Label } from "./ui";

/** Class X sits the ICSE, Class XII the ISC (CISCE). */
const EXAM: Record<string, string> = { X: "ICSE", XII: "ISC" };
/** Until the school publishes results, the dial shows empty tracks for the last three sessions of each exam. */
const HAS = results.rows.length > 0;
const SESSIONS = ["2025–26", "2024–25", "2023–24"];
const SLOTS: typeof results.rows = (["XII", "X"] as const).flatMap((cls) => SESSIONS.map((year) => ({ cls, year, registered: 0, passed: 0, pct: 0 })));
/** Outer ring = latest Class XII session, inner ring = oldest Class X. */
const RINGS = (HAS ? [...results.rows] : SLOTS).sort((a, b) => (a.cls === b.cls ? b.year.localeCompare(a.year) : a.cls === "XII" ? -1 : 1));
const C = 300; // viewBox centre
const R0 = 262;
const STEP = 34;
const SW = 20;
const COLORS: Record<string, string[]> = { XII: ["#F2A65A", "#E8935A", "#D39550"], X: ["#B9D3DA", "#9DB7C0", "#7FA3AE"] };
const TOTAL = results.rows.reduce((n, r) => n + r.passed, 0);
const REG = results.rows.reduce((n, r) => n + r.registered, 0);

function ringColor(i: number) {
  const r = RINGS[i];
  const k = RINGS.filter((x, j) => x.cls === r.cls && j < i).length;
  return COLORS[r.cls][k % 3];
}

export default function Results() {
  const ref = useRef<HTMLElement>(null);
  const [hot, setHot] = useState<number | null>(null);
  const centre = hot === null ? null : RINGS[hot];

  useGSAP(
    () => {
      const root = ref.current!;
      const reduce = prefersReducedMotion();
      const arcs = gsap.utils.toArray<SVGCircleElement>(".a-ring__arc", root);
      arcs.forEach((a) => {
        const len = Number(a.dataset.len);
        const target = Number(a.dataset.off);
        if (reduce) {
          a.style.strokeDashoffset = String(target);
          return;
        }
        a.style.strokeDashoffset = String(len);
      });
      if (reduce) return;
      const tl = gsap.timeline({ scrollTrigger: { trigger: ".a-rings", start: "top 78%", end: "center 45%", scrub: 0.8 } });
      arcs.forEach((a, i) => tl.to(a, { strokeDashoffset: Number(a.dataset.off), ease: "power2.out", duration: 1 }, i * 0.14));
      if (root.querySelector(".a-ring__gap")) tl.from(".a-ring__gap", { autoAlpha: 0, scale: 0.4, transformOrigin: "50% 50%", duration: 0.4 }, ">-0.2");

      gsap.utils.toArray<HTMLElement>("[data-count]", root).forEach((el) => {
        const end = Number(el.dataset.count);
        const dec = Number(el.dataset.dec ?? 0);
        const suf = el.dataset.suf ?? "";
        const o = { v: 0 };
        el.textContent = (0).toFixed(dec) + suf;
        ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: () => gsap.to(o, { v: end, duration: 2.2, ease: "expo.out", onUpdate: () => (el.textContent = o.v.toFixed(dec) + suf) }) });
      });
      gsap.fromTo(".a-res2__band", { clipPath: "inset(6% 3% 6% 3% round 36px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "top 15%", scrub: true } });
      gsap.from(".a-res2__left > *", { y: 50, autoAlpha: 0, stagger: 0.08, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: root, start: "top 65%" } });
      gsap.to(".a-res2__glow", { rotate: 360, duration: 60, repeat: -1, ease: "none" });
    },
    { scope: ref },
  );

  /** Figures with a value (real or still to confirm) count up; the rest wait for the school. */
  const big = results.glance.filter((g) => /\d/.test(g.value));
  const pending = results.glance.filter((g) => !/\d/.test(g.value));

  return (
    <section ref={ref} id="results" className="a-res2" data-a-theme="dark" aria-labelledby="a-res2-h">
      <div className="a-res2__band">
        <div className="a-res2__glow" aria-hidden />
        <div className="a-wrap a-res2__in">
          <div className="a-res2__left">
            <Label n="07" tone="light">
              Results at a glance · {school.boardExams}
            </Label>
            <h2 id="a-res2-h" className="a-h2 a-res2__h">
              ICSE and ISC results, <em>to come from the school.</em>
            </h2>

            <ul className="a-res2__big">
              {big.map((g) => {
                const n = parseFloat(g.value);
                const dec = (g.value.split(".")[1] ?? "").replace(/\D/g, "").length;
                const suf = g.value.replace(/^[\d.]+/, "");
                return (
                  <li key={g.label}>
                    <p className="a-res2__v" data-count={n} data-dec={dec} data-suf={suf}>
                      {g.value}
                    </p>
                    <p className="a-res2__l">{g.label}</p>
                    <p className="a-res2__n a-mono">{g.note}</p>
                    <Placeholder status={g.status} />
                  </li>
                );
              })}
            </ul>

            <ul className="a-res2__pending" aria-label="Figures the school will add">
              {pending.map((g) => (
                <li key={g.label}>
                  <span>{g.label}</span>
                  <Placeholder status={g.status} />
                </li>
              ))}
            </ul>

            <div className="a-res2__ctas">
              {results.buttons.map((b, i) => (
                <a key={b} href={i === 2 ? "#toppers" : "#results"} className={clsx("a-btn", i === 0 ? "a-btn--primary" : "a-btn--light")}>
                  <span className="a-btn__t">{b}</span>
                  <span className="a-btn__i" aria-hidden>
                    {i === 0 ? "→" : "↗"}
                  </span>
                </a>
              ))}
            </div>
          </div>

          <div className="a-rings">
            <div className="a-rings__dial">
            <svg viewBox="0 0 600 600" className="a-rings__svg" role="img" aria-label={HAS ? "Board exam pass rates, one ring per class and session" : "Board results to come from the school, one ring per class and session"}>
              <defs>
                <radialGradient id="a-ring-core" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="rgba(242,166,90,.16)" />
                  <stop offset="1" stopColor="rgba(242,166,90,0)" />
                </radialGradient>
              </defs>
              <circle cx={C} cy={C} r={R0 - STEP * RINGS.length + 6} fill="url(#a-ring-core)" />
              {RINGS.map((r, i) => {
                const rad = R0 - i * STEP;
                const len = 2 * Math.PI * rad;
                const off = len * (1 - r.pct / 100);
                const on = hot === i;
                const dim = hot !== null && !on;
                // the 99.24% gap: mark where the ring stops
                const endA = -Math.PI / 2 + 2 * Math.PI * (r.pct / 100);
                return (
                  <g key={r.cls + r.year} className={clsx("a-ring", on && "is-on", dim && "is-dim")}>
                    <circle cx={C} cy={C} r={rad} className="a-ring__track" strokeWidth={SW} />
                    {HAS && (
                    <circle
                      cx={C}
                      cy={C}
                      r={rad}
                      className="a-ring__arc"
                      stroke={ringColor(i)}
                      strokeWidth={SW}
                      strokeDasharray={len}
                      strokeDashoffset={off}
                      data-len={len}
                      data-off={off}
                      transform={`rotate(-90 ${C} ${C})`}
                    />
                    )}
                    {HAS && r.pct < 100 && (
                      <g className="a-ring__gap">
                        <line x1={C + Math.cos(endA) * (rad - 16)} y1={C + Math.sin(endA) * (rad - 16)} x2={C + Math.cos(endA) * (rad + 34)} y2={C + Math.sin(endA) * (rad + 34)} />
                        <text x={C + Math.cos(endA) * (rad + 40) - 4} y={C + Math.sin(endA) * (rad + 40) - 4} textAnchor="end">
                          1 student
                        </text>
                      </g>
                    )}
                    <circle
                      cx={C}
                      cy={C}
                      r={rad}
                      className="a-ring__hit"
                      strokeWidth={STEP}
                      onPointerEnter={() => setHot(i)}
                      onPointerLeave={() => setHot(null)}
                    />
                  </g>
                );
              })}
            </svg>
            <div className="a-rings__centre" aria-live="polite">
              {centre && !HAS ? (
                <>
                  <p className="a-rings__num">—</p>
                  <p className="a-rings__cap">
                    {EXAM[centre.cls]} · Class {centre.cls} · {centre.year}
                  </p>
                  <p className="a-mono a-rings__sub">Result to come from the school</p>
                </>
              ) : centre ? (
                <>
                  <p className="a-rings__num">{centre.pct}%</p>
                  <p className="a-rings__cap">
                    {EXAM[centre.cls]} · Class {centre.cls} · {centre.year}
                  </p>
                  <p className="a-mono a-rings__sub">
                    {centre.passed} of {centre.registered} passed
                  </p>
                </>
              ) : !HAS ? (
                <>
                  <p className="a-rings__num">—</p>
                  <p className="a-rings__cap">Results to come from the school</p>
                  <p className="a-mono a-rings__sub">ICSE (Class X) &amp; ISC (Class XII)</p>
                </>
              ) : (
                <>
                  <p className="a-rings__num" data-count={TOTAL}>
                    {TOTAL}
                  </p>
                  <p className="a-rings__cap">of {REG} students passed</p>
                  <p className="a-mono a-rings__sub">
                    ICSE &amp; ISC · {RINGS[RINGS.length - 1].year.slice(0, 4)}–{RINGS[0].year.slice(-2)}
                  </p>
                </>
              )}
            </div>
            </div>

            <ul className="a-rings__key" role="table" aria-label="Board results by class and session">
              {RINGS.map((r, i) => (
                <li
                  key={r.cls + r.year}
                  role="row"
                  tabIndex={0}
                  className={clsx(hot === i && "is-on")}
                  onPointerEnter={() => setHot(i)}
                  onPointerLeave={() => setHot(null)}
                  onFocus={() => setHot(i)}
                  onBlur={() => setHot(null)}
                >
                  <span className="a-rings__sw" style={{ background: ringColor(i) }} aria-hidden />
                  <span role="cell">
                    {EXAM[r.cls]} · Class {r.cls} <i>{r.year}</i>
                  </span>
                  <span role="cell" className="a-mono">
                    {HAS ? `${r.passed}/${r.registered}` : <Placeholder status="placeholder" label="To come" />}
                  </span>
                  <b role="cell">{HAS ? `${r.pct}%` : "—"}</b>
                </li>
              ))}
            </ul>
            <p className="a-mono a-rings__src">{HAS ? `Source: ${results.source}` : results.source}</p>
          </div>
        </div>

        <div id="toppers" className="a-wrap a-tops">
          <p className="a-mono a-tops__h">Our toppers &amp; achievers · 2025–26</p>
          <ul className="a-tops__row">
            {results.toppers.map((t) => (
              <li key={t.name} className="a-tops__card">
                <span className="a-tops__frame" aria-hidden>
                  <svg viewBox="0 0 40 40">
                    <circle cx="20" cy="15" r="7" />
                    <path d="M6 38c2-9 8-13 14-13s12 4 14 13" />
                  </svg>
                  <i className="a-tops__shine" />
                </span>
                <span className="a-tops__t">
                  <b>{t.name}</b>
                  <small>Photo, name and score from the school</small>
                </span>
                <Placeholder status={t.status} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
