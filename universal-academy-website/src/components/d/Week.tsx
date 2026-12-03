"use client";

import Image from "next/image";
import clsx from "clsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { img } from "@/content/media";
import { thisWeek as staticWeek, events } from "@/content/school";
import { Head, Section } from "./Bits";
import Reveal from "./Reveal";
import Icon from "./icons";

const STORY_MS = 3200;
type Ev = (typeof events)[number];
/** Live week from the CMS: every day carries its resolved photo (`src`, `alt`). */
type LiveWeek = { week: number; range: string; note: string; days: { day: string; date: string; title: string; who: string; image: string; src: string; alt: string }[] };
const photo = (d: { image: string; src?: string; alt?: string }) => (d.src ? { src: d.src, alt: d.alt ?? "" } : img(d.image));

/** This Week at School as big stories: they play by themselves (3.2 s a day), pause on hover, focus and when off-screen. */
export default function Week({ upcoming, week }: { upcoming: Ev[]; week?: LiveWeek }) {
  const thisWeek: { week: number; range: string; note: string; days: { day: string; date: string; title: string; who: string; image: string; src?: string; alt?: string }[] } = week ?? staticWeek;
  const [i, setI] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const sw = useRef<number | null>(null);
  const days = thisWeek.days;
  const day = days[i] ?? days[0];
  const m = photo(day);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting && !reduced), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const playing = seen && !userPaused && !hover;
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setI((x) => (x + 1) % days.length), STORY_MS);
    return () => window.clearTimeout(t);
  }, [playing, i, days.length]);

  const go = useCallback((n: number) => setI((n + days.length) % days.length), [days.length]);
  const scrollRail = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * Math.min(640, rail.current.clientWidth * 0.8), behavior: "smooth" });

  return (
    <Section id="week" className="d-week">
      <Head kicker={`Week ${thisWeek.week} · ${thisWeek.range}`} title={<>This week at <em>school</em></>} />
      <div ref={root} className="d-week__grid">
        <Reveal
          className="d-story"
          style={{ touchAction: "pan-y" }}
        >
          <div
            className="d-story__in"
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            onFocus={() => setHover(true)}
            onBlur={() => setHover(false)}
            onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("button")) sw.current = e.clientX; }}
            onPointerUp={(e) => {
              const x = sw.current; sw.current = null;
              if (x !== null && Math.abs(e.clientX - x) > 50) go(i + (e.clientX < x ? 1 : -1));
            }}
          >
            <div className="d-story__bars" aria-hidden>
              {days.map((d, n) => (
                <i key={d.day} className={clsx(n < i && "is-done", n === i && "is-now")}>
                  {n === i && <b key={`${i}`} style={{ animationDuration: `${STORY_MS}ms`, animationPlayState: playing ? "running" : "paused" }} />}
                </i>
              ))}
            </div>
            <div className="d-story__img" key={day.day}>
              <Image src={m.src} alt={m.alt} fill sizes="(max-width: 899px) 100vw, 62vw" />
            </div>
            <div className="d-story__cap" aria-live="polite">
              <p>{day.day} · {day.date}</p>
              <h3>{day.title}</h3>
              <span>{day.who}</span>
            </div>
            <button type="button" className="d-story__nav d-story__nav--p" onClick={() => go(i - 1)} aria-label="Previous day"><Icon name="chevL" size={22} /></button>
            <button type="button" className="d-story__nav d-story__nav--n" onClick={() => go(i + 1)} aria-label="Next day"><Icon name="chevR" size={22} /></button>
            <button type="button" className="d-story__pp" onClick={() => setUserPaused((a) => !a)} aria-label={playing ? "Pause the stories" : "Play the stories"} aria-pressed={userPaused}>
              <Icon name={userPaused || !seen ? "play" : "pause"} size={14} />
            </button>
          </div>
        </Reveal>

        <Reveal className="d-week__days" delay={120}>
          <ol className="d-days" aria-label="Days this week">
            {days.map((d, n) => {
              const t = photo(d);
              return (
                <li key={d.day}>
                  <button type="button" className={clsx("d-day", n === i && "is-on")} aria-current={n === i} onClick={() => setI(n)}>
                    <span className="d-day__ring">
                      <Image src={t.src} alt="" width={96} height={96} sizes="96px" />
                    </span>
                    <span className="d-day__t">
                      <b>{d.day} · {d.date}</b>
                      {d.title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="d-fine">{thisWeek.note}</p>
        </Reveal>
      </div>

      <Reveal className="d-events">
        <div className="d-events__head">
          <h3 className="d-h3">Coming up</h3>
          <div className="d-arrows">
            <button type="button" onClick={() => scrollRail(-1)} aria-label="Earlier events"><Icon name="chevL" size={18} /></button>
            <button type="button" onClick={() => scrollRail(1)} aria-label="Later events"><Icon name="chevR" size={18} /></button>
          </div>
        </div>
        <ul ref={rail} className="d-rail2" tabIndex={0} aria-label="Upcoming events, scroll sideways">
          {upcoming.map((e) => (
            <li key={e.date + e.title} className={clsx("d-ev", `d-ev--${e.kind.toLowerCase()}`)}>
              <p className="d-ev__date"><b>{e.day}</b>{e.month}</p>
              <span className="d-ev__kind">{e.kind}</span>
              <h4>{e.title}</h4>
              <p>{e.detail}</p>
            </li>
          ))}
        </ul>
      </Reveal>
    </Section>
  );
}
