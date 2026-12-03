"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { events, news, type Status } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { Icon, Label, Photo, hasPhoto } from "./ui";
import Dust from "./Dust";

/** A school photo for each notice tag and event (no stock: every image is the school's own). */
const TAG_IMG: Record<string, string> = { Admissions: "students-line", Academics: "library-books", Exams: "class-seniors", Fees: "film-campus-2" };
const EVENT_IMG: Record<string, string> = {
  Deepawali: "stage-glow",
  "School reopens": "film-campus",
  "Visit to Buddha Park": "kg-day",
  "Annual Sports Day": "sport-torchrun",
  "National Law Day": "students-assembly",
  "Parent–Teacher Meeting": "guests",
  "PT-III exams begin": "class-seniors",
  "Winter Carnival": "field-dance-2",
  "National Mathematics Day": "class-primary",
  "Winter vacation begins": "film-campus-2",
};

/** An item's own status badge, if the content marks it (sample calendar entries, notices to confirm). */
const statusOf = (x: object) => (x as { status?: Status }).status;
/** A photo key that exists in the media registry, else the fallback. */
const pick = (k: string | undefined, fallback: string) => (hasPhoto(k) ? k : fallback);

/** One split-flap digit: cycles through a few digits, then lands on its value. */
function Flap({ value, run }: { value: string; run: number }) {
  const [shown, setShown] = useState(value);
  const [flipKey, setFlipKey] = useState(0);
  useEffect(() => {
    if (run === 0 || prefersReducedMotion()) return;
    let n = 0;
    const steps = 5 + Math.floor(Math.random() * 4);
    const id = window.setInterval(() => {
      n++;
      setShown(n >= steps ? value : String(Math.floor(Math.random() * 10)));
      setFlipKey((k) => k + 1);
      if (n >= steps) clearInterval(id);
    }, 70);
    return () => clearInterval(id);
  }, [run, value]);
  return (
    <span className="c-flap" aria-hidden>
      <span key={flipKey} className="c-flap__inner">
        {shown}
      </span>
    </span>
  );
}

function EventCard({ e, dup }: { e: (typeof events)[number]; dup?: boolean }) {
  const ref = useRef<HTMLLIElement>(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(
      ([en]) => {
        if (en.isIntersecting) setRun((r) => r + 1);
      },
      { root: el.closest(".c-rail__viewport"), threshold: 0.9 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <li ref={ref} className="c-ev" aria-hidden={dup || undefined}>
      <div className="c-ev__photo" aria-hidden>
        <Photo k={pick(EVENT_IMG[e.title] ?? (e as { image?: string }).image, "film-campus")} sizes="300px" alt="" />
      </div>
      <time dateTime={e.date} className="c-ev__date">
        <span className="sr-only">
          {e.day} {e.month}
        </span>
        <span className="c-ev__digits">
          <Flap value={e.day[0]} run={run} />
          <Flap value={e.day[1]} run={run} />
        </span>
        <span className="c-ev__month">{e.month}</span>
      </time>
      <span className="c-ev__kind">
        {e.kind} {statusOf(e) && <Placeholder status={statusOf(e)!} />}
      </span>
      <h4 className="c-ev__title">{e.title}</h4>
      <p className="c-ev__detail">{e.detail}</p>
    </li>
  );
}

/** News & Announcements notice board + upcoming events on a departure-board rail. */
export default function News() {
  const root = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);

  useGSAP(
    () => {
      const reduce = prefersReducedMotion();
      if (!reduce) {
        gsap.from(gsap.utils.toArray(".c-news__head > *, .c-notice", root.current), {
          y: 30,
          autoAlpha: 0,
          stagger: 0.07,
          duration: 1.2,
          ease: "expo.out",
          scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
        });
      }
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (pointer: fine)", () => {
        if (reduce) return;
        // continuous rail: ticker-driven scrollLeft so drag/keyboard still work
        const vp = rail.current!;
        let speed = 0.55;
        let target = 0.55;
        let carry = 0;
        const half = () => track.current!.scrollWidth / 2;
        const tick = () => {
          speed += (target - speed) * 0.06;
          carry += speed;
          const step = Math.trunc(carry);
          carry -= step;
          if (step) {
            vp.scrollLeft += step;
            if (vp.scrollLeft >= half()) vp.scrollLeft -= half();
          }
        };
        gsap.ticker.add(tick);
        const stop = () => (target = 0);
        const go = () => (target = 0.55);
        vp.addEventListener("pointerenter", stop);
        vp.addEventListener("pointerleave", go);
        vp.addEventListener("focusin", stop);
        vp.addEventListener("focusout", go);
        return () => {
          gsap.ticker.remove(tick);
          vp.removeEventListener("pointerenter", stop);
          vp.removeEventListener("pointerleave", go);
          vp.removeEventListener("focusin", stop);
          vp.removeEventListener("focusout", go);
        };
      });
    },
    { scope: root },
  );

  const nudge = (dir: number) => {
    const vp = rail.current!;
    vp.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  return (
    <section ref={root} id="news" className="c-news c-tone--night" aria-label="News and announcements">
      <Dust density={0.6} />
      <div className="c-news__grid">
        <div className="c-news__head">
          <Label hi="समाचार" en="News & Announcements" />
          <h2 className="c-h2">
            The notice <em>board</em>
          </h2>
          <p className="c-news__lede">Circulars and notices from the school office.</p>
          <a href="#news" className="c-btn c-btn--gold">
            All notices & circulars <Icon name="arrow" size={18} />
          </a>
        </div>
        <ul className="c-notices">
          {news.map((n, i) => (
            <li key={`${n.title}-${i}`} className="c-notice">
              <a href="#news" className="c-notice__link" data-cursor="Read">
                <span className="c-notice__thumb" aria-hidden>
                  <Photo k={pick(TAG_IMG[n.tag], "library")} sizes="120px" alt="" />
                </span>
                <span className="c-notice__meta">
                  <span className="c-tag">{n.tag}</span>
                  <span>{n.date}</span>
                </span>
                <span className="c-notice__title">
                  {n.title} {statusOf(n) && <Placeholder status={statusOf(n)!} />}
                </span>
                <Icon name="arrow" className="c-notice__arrow" />
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="c-rail">
        <div className="c-rail__head">
          <Label hi="आगामी" en="Upcoming · School calendar" />
          <div className="c-rail__btns">
            <button type="button" className="c-round" onClick={() => nudge(-1)} aria-label="Earlier events">
              <Icon name="arrowL" />
            </button>
            <button type="button" className="c-round" onClick={() => nudge(1)} aria-label="Later events">
              <Icon name="arrow" />
            </button>
          </div>
        </div>
        <div ref={rail} className="c-rail__viewport" tabIndex={0} role="region" aria-label="Upcoming events" data-lenis-prevent-horizontal>
          <ul ref={track} className="c-rail__track">
            {events.map((e, i) => (
              <EventCard key={`${e.date}-${i}`} e={e} />
            ))}
            {events.map((e, i) => (
              <EventCard key={`${e.date}-${i}-b`} e={e} dup />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
