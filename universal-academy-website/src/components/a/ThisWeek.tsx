"use client";

import Image from "next/image";
import clsx from "clsx";
import { Fragment, useCallback, useRef, useState } from "react";
import { thisWeek } from "@/content/school";
import { img } from "@/content/media";
import Placeholder from "@/components/shared/Placeholder";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { ridgePath } from "./hooks";
import Icon from "./Icons";
import Modal from "./Modal";
import Ambient from "./Ambient";

import { Label, useRise } from "./ui";

const DAYS = thisWeek.days;
/** The whole week is a sample built from the school's real activities (see thisWeek.note), so every day is marked. */
const ILLUSTRATIVE = new Set(DAYS.map((d) => d.day));
const PIN_Y = DAYS.map((_, i) => (i % 2 === 0 ? 34 : 118));
const RIDGE = (() => {
  const pts: [number, number][] = [[0, 96]];
  DAYS.forEach((_, i) => {
    const x = 100 + i * 200;
    pts.push([x - 55, (PIN_Y[i] + (PIN_Y[i - 1] ?? 96)) / 2 + (i % 2 ? -14 : 18)]);
    pts.push([x, PIN_Y[i]]);
  });
  pts.push([1145, 70], [1200, 92]);
  return pts;
})();
const D = ridgePath(RIDGE);

export default function ThisWeek() {
  const ref = useRef<HTMLElement>(null);
  const [film, setFilm] = useState(false);
  const close = useCallback(() => setFilm(false), []);
  useRise(ref);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: ".a-journal", start: "top 78%", end: "bottom 62%", scrub: 0.8 } });
        tl.fromTo(".a-journal__line", { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", duration: 6 }, 0);
        DAYS.forEach((_, i) => {
          tl.fromTo(`.a-jpin--${i}`, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, ease: "back.out(2.4)", duration: 0.5 }, i + 0.4)
            .fromTo(
              `.a-jcard--${i}`,
              { autoAlpha: 0, y: i % 2 ? -26 : 26, clipPath: i % 2 ? "inset(0% 0% 100% 0%)" : "inset(100% 0% 0% 0%)" },
              { autoAlpha: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)", ease: "power3.out", duration: 0.8 },
              i + 0.5,
            )
            .fromTo(`.a-jcard--${i} img`, { scale: 1.12 }, { scale: 1, ease: "power2.out", duration: 1 }, i + 0.5);
        });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="this-week" className="a-week a-has-amb" data-a-theme="light">
      <Ambient tone="warm" />
      <div className="a-wrap">
        <div className="a-week__head">
          <div>
            <Label n="05">This week at school · Week {thisWeek.week}</Label>
            <h2 className="a-h2" data-rise>
              A week in the valley, <em>day by day.</em>
            </h2>
          </div>
          <div className="a-week__side" data-rise>
            <p className="a-week__range a-mono">{thisWeek.range}</p>
            <button type="button" className="a-weekplay" onClick={() => setFilm(true)}>
              <span className="a-weekplay__ring">
                <Icon name="play" size={16} />
              </span>
              <span>
                <b>Play the 60-second week</b>
                <small>Six days, ten seconds each</small>
              </span>
            </button>
          </div>
        </div>

        <div className="a-journal">
          <div className="a-journal__band" aria-hidden>
            <svg viewBox="0 0 1200 152" preserveAspectRatio="none">
              <defs>
                <linearGradient id="a-ridge-fade" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#173F30" stopOpacity="0.09" />
                  <stop offset="1" stopColor="#173F30" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${D} L1200,152 L0,152 Z`} className="a-journal__fill" />
              <path d={D} className="a-journal__line" pathLength={1} />
            </svg>
            {DAYS.map((d, i) => (
              <span key={d.day} className={clsx("a-jpin", `a-jpin--${i}`)} style={{ left: `${((i + 0.5) / 6) * 100}%`, top: `${(PIN_Y[i] / 152) * 100}%` }}>
                <span>{d.day}</span>
              </span>
            ))}
          </div>
          <ol className="a-journal__cards">
            {DAYS.map((d, i) => {
              const m = img(d.image);
              return (
                <li key={d.day} className={clsx("a-jcard", `a-jcard--${i}`, i % 2 ? "is-low" : "is-high")} style={{ gridColumn: i + 1 }}>
                  <div className="a-jcard__img">
                    <Image src={m.src} alt={m.alt} fill sizes="(max-width: 1023px) 70vw, 16vw" />
                    {ILLUSTRATIVE.has(d.day) && <Placeholder status="sample" label="Illustrative" className="a-badge-tl" />}
                  </div>
                  <p className="a-jcard__d a-mono">
                    <b>{d.day}</b> {d.date}
                  </p>
                  <p className="a-jcard__t">{d.title}</p>
                  <p className="a-jcard__w">{d.who}</p>
                </li>
              );
            })}
          </ol>
        </div>
        <p className="a-week__note">{thisWeek.note}</p>

        <div className="a-archive">
          <div className="a-archive__head">
            <p className="a-mono">Past weeks</p>
            <span className="a-archive__rule" aria-hidden />
          </div>
          <ul className="a-archive__row">
            {thisWeek.archive.map((w) => {
              const m = img(w.image);
              return (
                <li key={w.week} className="a-wk" data-rise>
                  <div className="a-wk__a">
                    <span className="a-wk__img">
                      <Image src={m.src} alt={m.alt} fill sizes="(max-width: 1023px) 70vw, 22vw" />
                    </span>
                    <span className="a-wk__n a-mono">
                      Week {w.week} · {w.range}
                    </span>
                    <span className="a-wk__h">{w.highlights.join(" · ")}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <Modal open={film} onClose={close} label="The 60-second week" className="a-wfmodal">
        <WeekFilm />
      </Modal>
    </section>
  );
}

/** Self-made micro-film: six days, photo push-ins and type, story-style progress bar. */
function WeekFilm() {
  const ref = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);

  useGSAP(
    () => {
      const reduced = prefersReducedMotion();
      const slides = gsap.utils.toArray<HTMLElement>(".a-wf__slide");
      const bars = gsap.utils.toArray<HTMLElement>(".a-wf__bar i");
      const t = gsap.timeline({ onComplete: () => setDone(true) });
      gsap.set(slides, { autoAlpha: 0 });
      slides.forEach((s, i) => {
        const at = i * 10;
        t.addLabel(`d${i}`, at);
        t.call(() => setIdx(i), [], at);
        t.to(s, { autoAlpha: 1, duration: 0.9, ease: "power2.out" }, at);
        if (i > 0) t.to(slides[i - 1], { autoAlpha: 0, duration: 0.9 }, at);
        if (!reduced) {
          t.fromTo(s.querySelector("img"), { scale: 1.02 }, { scale: 1.16, duration: 10.9, ease: "none" }, at);
          t.from(s.querySelectorAll(".a-wf__w"), { yPercent: 110, autoAlpha: 0, duration: 1, ease: "expo.out", stagger: 0.05 }, at + 0.35);
          t.from(s.querySelectorAll(".a-wf__meta"), { autoAlpha: 0, y: 14, duration: 0.8, ease: "expo.out" }, at + 0.2);
        }
        t.fromTo(bars[i], { scaleX: 0 }, { scaleX: 1, duration: 10, ease: "none" }, at);
      });
      tl.current = t;
    },
    { scope: ref },
  );

  const go = (i: number) => {
    const t = tl.current;
    if (!t) return;
    const n = (i + DAYS.length) % DAYS.length;
    setDone(false);
    t.seek(`d${n}`, false);
    // repaint bars to match the jump
    gsap.utils.toArray<HTMLElement>(".a-wf__bar i", ref.current).forEach((b, k) => gsap.set(b, { scaleX: k < n ? 1 : 0 }));
    if (!paused) t.play();
  };
  const togglePause = () => {
    const t = tl.current;
    if (!t) return;
    if (done) {
      setDone(false);
      setPaused(false);
      t.restart();
      return;
    }
    t.paused(!paused);
    setPaused(!paused);
  };

  return (
    <div ref={ref} className="a-wf">
      <div className="a-wf__bar" aria-hidden>
        {DAYS.map((d) => (
          <span key={d.day}>
            <i />
          </span>
        ))}
      </div>
      <div className="a-wf__stage">
        {DAYS.map((d, i) => {
          const m = img(d.image);
          return (
            <div key={d.day} className="a-wf__slide" aria-hidden={i !== idx}>
              <Image src={m.src} alt={m.alt} fill sizes="(max-width: 800px) 100vw, 70vw" />
              <div className="a-wf__shade" />
              <div className="a-wf__copy">
                <p className="a-wf__meta a-mono">
                  Week {thisWeek.week} · {d.day} {d.date}
                  {ILLUSTRATIVE.has(d.day) && <Placeholder status="sample" label="Illustrative" />}
                </p>
                <p className="a-wf__title">
                  {d.title.split(" ").map((w, k) => (
                    <Fragment key={k}>
                      <span className="a-wf__m">
                        <span className="a-wf__w">{w}</span>
                      </span>{" "}
                    </Fragment>
                  ))}
                </p>
                <p className="a-wf__meta a-wf__who">{d.who}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="a-wf__ctrl">
        <button type="button" onClick={() => go(idx - 1)} aria-label="Previous day" className="a-round">
          <Icon name="arrowL" size={18} />
        </button>
        <button type="button" onClick={togglePause} aria-label={done ? "Replay" : paused ? "Play" : "Pause"} className="a-round a-round--solid">
          <Icon name={done || paused ? "play" : "pause"} size={16} />
        </button>
        <button type="button" onClick={() => go(idx + 1)} aria-label="Next day" className="a-round">
          <Icon name="arrow" size={18} />
        </button>
        <p className="a-wf__day a-mono" aria-live="polite">
          {DAYS[idx].day} · {String(idx + 1).padStart(2, "0")} / 06
        </p>
      </div>
    </div>
  );
}
