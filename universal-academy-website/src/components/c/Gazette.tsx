"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { useLenis } from "@/components/shared/SmoothScroll";
import { school, thisWeek, type Status } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { Icon, Label, Photo, toRoman } from "./ui";

const ILLUSTRATIVE = new Set(["Tue", "Thu"]); // only when thisWeek.note says Tuesday and Thursday are illustrative
const LEAD = 2; // Wednesday leads the front page
const PAGE_MS = 10000; // 6 pages × 10 s = the 60-second week
const TITLE = `The ${school.name.split(" ")[0]} Gazette`;
/** Volume = the school's year (Greenwood opened in April 2013, so 2026 is Vol. XIII). */
const VOL = toRoman(Math.max(1, new Date().getFullYear() - school.founded.year));

type Day = (typeof thisWeek.days)[number];
/** Badge for a day: its own status, else the week's, else what the note says (a Tue/Thu rule, or a whole sample week). */
function dayStatus(d: Day): Status | undefined {
  const own = (d as { status?: Status }).status ?? (thisWeek as { status?: Status }).status;
  if (own) return own;
  if (/tuesday and thursday/i.test(thisWeek.note)) return ILLUSTRATIVE.has(d.day) ? "sample" : undefined;
  return /sample|illustrative/i.test(thisWeek.note) ? "sample" : undefined;
}

/** "The Greenwood Gazette": a broadsheet front page of the week, and a 60-second player. */
export default function Gazette() {
  const root = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 70%", once: true }, defaults: { ease: "expo.out" } });
      tl.from(q(".c-gz__rule"), { scaleX: 0, duration: 1.4, stagger: 0.1, ease: "power3.inOut" }, 0)
        .from(q(".c-gz__title"), { yPercent: 40, autoAlpha: 0, duration: 1.4 }, 0.2)
        .from(q(".c-gz__meta > *"), { autoAlpha: 0, y: 8, duration: 1, stagger: 0.06 }, 0.5)
        .from(q(".c-gz__col"), { autoAlpha: 0, y: 40, duration: 1.2, stagger: 0.08 }, 0.6)
        .from(q(".c-gz__col-rule"), { scaleY: 0, transformOrigin: "50% 0", duration: 1.4, stagger: 0.08, ease: "power3.inOut" }, 0.7);
    },
    { scope: root },
  );

  const days = thisWeek.days;
  const leadAt = Math.min(LEAD, days.length - 1);
  const lead = days[leadAt];
  const rest = days.filter((_, i) => i !== leadAt);
  const leadDek = (lead as { body?: string }).body ?? "The week's lead story from around the school.";

  return (
    <section ref={root} id="this-week" className="c-gz c-tone--ivory" aria-label="This week at school">
      <div className="c-gz__top">
        <Label hi="इस सप्ताह" en="This Week at School" tone="ink" />
        <button type="button" className="c-btn c-btn--ink c-gz__play" data-cursor="Play" onClick={() => setPlaying(true)}>
          <span className="c-gz__play-dot">
            <Icon name="play" size={14} />
          </span>
          Play the week · 60 s
        </button>
      </div>

      <div className="c-gz__paper">
        <span className="c-gz__rule c-gz__rule--double" aria-hidden />
        <div className="c-gz__mast">
          <p className="c-gz__meta">
            <span>Vol. {VOL}</span>
            <span>Dehradun</span>
            <span>Price: one curious mind</span>
          </p>
          <h2 className="c-gz__title">{TITLE}</h2>
          <p className="c-gz__meta">
            <span>Week {thisWeek.week}</span>
            <span>{thisWeek.range.replace(/ /g, " ")}</span>
            <span>Playgroup to Class XII</span>
          </p>
        </div>
        <span className="c-gz__rule" aria-hidden />

        <div className="c-gz__grid">
          <article className="c-gz__col c-gz__col--lead">
            <p className="c-gz__kicker">
              {lead.day} · {lead.date} · Front page
            </p>
            <h3 className="c-gz__headline">{lead.title}</h3>
            <div className="c-gz__photo c-gz__photo--lead">
              <Photo k={lead.image} sizes="(min-width:1024px) 40vw, 100vw" />
            </div>
            <p className="c-gz__who">
              {lead.who} <DayBadge d={lead} />
            </p>
            <p className="c-gz__dek">{leadDek}</p>
          </article>
          {rest.map((d) => (
            <article key={d.day} className="c-gz__col">
              <i className="c-gz__col-rule" aria-hidden />
              <p className="c-gz__kicker">
                {d.day} · {d.date}
              </p>
              <div className="c-gz__photo" data-reveal>
                <Photo k={d.image} sizes="(min-width:1024px) 16vw, 50vw" />
              </div>
              <h3 className="c-gz__headline c-gz__headline--sm">{d.title}</h3>
              <p className="c-gz__who">
                {d.who} <DayBadge d={d} />
              </p>
            </article>
          ))}
        </div>
        <span className="c-gz__rule" aria-hidden />
        <p className="c-gz__foot">{thisWeek.note}</p>
      </div>

      <div className="c-gz__archive">
        <p className="c-label c-label--ink">Back issues</p>
        <ul>
          {thisWeek.archive.map((a) => (
            <li key={a.week}>
              <a href="#this-week" className="c-gz__issue" data-cursor="Read">
                <span className="c-gz__issue-img">
                  <Photo k={a.image} sizes="120px" />
                </span>
                <span>
                  <span className="c-gz__issue-wk">
                    Week {a.week} · {a.range}
                  </span>
                  <span className="c-gz__issue-hl">{a.highlights.join(" · ")}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      {playing && <WeekPlayer onClose={() => setPlaying(false)} />}
    </section>
  );
}

/** 60-second sequence: six pages of the week, turned like a gazette with a progress bar. */
function WeekPlayer({ onClose }: { onClose: () => void }) {
  const days = thisWeek.days;
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lenis = useLenis();
  const reduce = prefersReducedMotion();
  const idxRef = useRef(idx);
  useEffect(() => {
    idxRef.current = idx;
  }, [idx]);

  const go = useCallback((i: number) => {
    elapsed.current = 0;
    setIdx(Math.max(0, Math.min(days.length - 1, i)));
  }, [days.length]);

  useEffect(() => {
    lenis?.stop();
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(idxRef.current + 1);
      if (e.key === "ArrowLeft") go(idxRef.current - 1);
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      document.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [lenis, onClose, go]);

  // timer
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      if (!paused) elapsed.current += dt;
      const p = Math.min(1, elapsed.current / PAGE_MS);
      bar.current?.querySelectorAll<HTMLElement>(".c-player__seg i").forEach((el, i) => {
        el.style.transform = `scaleX(${i < idxRef.current ? 1 : i === idxRef.current ? p : 0})`;
      });
      if (p >= 1) {
        if (idxRef.current < days.length - 1) go(idxRef.current + 1);
        else setPaused(true);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, go, days.length]);

  const d = days[idx];
  return (
    <div className={clsx("c-player", reduce && "is-reduced")} role="dialog" aria-modal="true" aria-label={`The week in 60 seconds, ${thisWeek.range}`}>
      <div ref={bar} className="c-player__bar">
        {days.map((x, i) => (
          <button key={x.day} type="button" className="c-player__seg" onClick={() => go(i)} aria-label={`${x.day}, ${x.title}`}>
            <i />
          </button>
        ))}
      </div>
      <div className="c-player__pages">
        {days.map((x, i) => (
          <div key={x.day} className={clsx("c-player__page", i === idx && "is-current", i < idx && "is-past")} aria-hidden={i !== idx}>
            <div className="c-player__photo">
              <Photo k={x.image} sizes="100vw" />
            </div>
            <div className="c-player__shade" />
          </div>
        ))}
        <div key={idx} className="c-player__copy">
          <p className="c-player__mast">
            {TITLE} · Week {thisWeek.week} · Page {idx + 1}
          </p>
          <span className="c-player__rule" />
          <p className="c-player__kicker">
            {d.day} · {d.date}
          </p>
          <h3 className="c-player__title">{d.title}</h3>
          <p className="c-player__who">
            {d.who} <DayBadge d={d} />
          </p>
        </div>
      </div>
      <div className="c-player__controls">
        <button type="button" className="c-round" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous day">
          <Icon name="arrowL" />
        </button>
        <button type="button" className="c-round c-round--gold" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"}>
          <Icon name={paused ? "play" : "pause"} />
        </button>
        <button type="button" className="c-round" onClick={() => go(idx + 1)} disabled={idx === days.length - 1} aria-label="Next day">
          <Icon name="arrow" />
        </button>
      </div>
      <button ref={closeRef} type="button" className="c-round c-player__close" onClick={onClose} aria-label="Close">
        <Icon name="close" />
      </button>
    </div>
  );
}

function DayBadge({ d }: { d: Day }) {
  const st = dayStatus(d);
  return st ? <Placeholder status={st} label={st === "sample" ? "Illustrative" : undefined} /> : null;
}
