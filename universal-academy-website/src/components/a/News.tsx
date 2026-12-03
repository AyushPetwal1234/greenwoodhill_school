"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { img } from "@/content/media";
import { events, news } from "@/content/school";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { Btn, Label, useRise } from "./ui";
import Ambient from "./Ambient";


const TODAY = "2026-11-02";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const live = news.filter((n) => n.expires >= TODAY);
const HALF = Math.ceil(events.length / 2);
const ROWS = [events.slice(0, HALF), events.slice(HALF)];
/** Thumbnails: notices by tag, events by kind (school photos only). */
const TAG_PHOTO: Record<string, string> = {
  Admissions: "film-campus",
  Academics: "library-books",
  Exams: "class-seniors",
  Notice: "students-assembly",
  Achievements: "award-ranking",
  Transport: "bus-fleet",
};
const FALLBACK_PHOTO = ["class-writing", "library-books", "campus-main", "students-assembly"];
/** One photo per notice, by tag, never the same photo twice in the list. */
const NOTICE_PHOTOS = (() => {
  const used = new Set<string>();
  return live.map((n, i) => {
    let k = TAG_PHOTO[n.tag];
    if (!k || used.has(k)) k = FALLBACK_PHOTO.find((f) => !used.has(f)) ?? FALLBACK_PHOTO[i % FALLBACK_PHOTO.length];
    used.add(k);
    return k;
  });
})();
const KIND_PHOTO: Record<string, string> = {
  Holiday: "stage-glow",
  Notice: "film-campus",
  Admissions: "class-primary",
  Event: "march-flags",
  Assembly: "students-assembly",
  PTM: "event-ptm",
  Exams: "class-seniors",
};
const eventPhoto = (e: (typeof events)[number]) => KIND_PHOTO[e.kind] ?? "film-campus";

export default function News() {
  const ref = useRef<HTMLElement>(null);
  useRise(ref);
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(".a-notice", { autoAlpha: 0, x: -30, duration: 1.2, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: ".a-notices", start: "top 80%" } });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="news" className="a-news a-has-amb" data-a-theme="light">
      <Ambient />
      <div className="a-wrap">
        <div className="a-news__head">
          <Label n="09">News, notices &amp; events</Label>
          <h2 className="a-h2" data-rise>
            What&rsquo;s on, <em>and what&rsquo;s next.</em>
          </h2>
        </div>
        <div className="a-news__grid">
          <div>
            <p className="a-mono a-news__sub">Notices &amp; circulars · {live.length} current</p>
            <ul className="a-notices">
              {live.map((n, i) => (
                <li key={n.title} className="a-notice">
                  <a href="#news" className="a-notice__a">
                    <span className="a-notice__thumb">
                      <Image src={img(NOTICE_PHOTOS[i]).src} alt="" fill sizes="96px" />
                    </span>
                    <span className="a-notice__main">
                      <span className="a-notice__tag a-mono">{n.tag}</span>
                      <span className="a-notice__t">{n.title}</span>
                    </span>
                    <span className="a-notice__exp a-mono">
                      <span>{n.date}</span>
                      <span>Valid to {fmt(n.expires)}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <Btn variant="ghost" href="#news">
              All notices &amp; circulars
            </Btn>
          </div>
          <div className="a-sky">
            <p className="a-mono a-news__sub">Upcoming · key dates, some to confirm</p>
            <Clouds />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Event cards drifting sideways like clouds. Speed reacts to scroll velocity; pauses on hover; native swipe on touch. */
function Clouds() {
  const box = useRef<HTMLDivElement>(null);
  const tracks = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch || prefersReducedMotion()) return;
    el.classList.add("is-drift");
    const st = ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top" });
    const xs = [0, -120];
    const base = [26, 18];
    let speed = 1;
    let hover = false;
    const enter = () => (hover = true);
    const leave = () => (hover = false);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    let halves = tracks.current.map((tr) => (tr ? tr.scrollWidth / 2 : 0));
    const measure = () => (halves = tracks.current.map((tr) => (tr ? tr.scrollWidth / 2 : 0)));
    window.addEventListener("resize", measure);
    const tick = (_t: number, dt: number) => {
      if (!st.isActive) return;
      const v = Math.min(6, Math.abs(st.getVelocity()) / 400);
      const target = hover ? 0 : 1 + v;
      speed += (target - speed) * Math.min(1, dt / 220);
      tracks.current.forEach((tr, i) => {
        if (!tr) return;
        const half = halves[i] || 1;
        xs[i] -= (base[i] * speed * dt) / 1000;
        if (-xs[i] >= half) xs[i] += half;
        tr.style.transform = `translate3d(${xs[i].toFixed(2)}px,0,0)`;
      });
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", measure);
      st.kill();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.classList.remove("is-drift");
    };
  }, []);

  return (
    <div ref={box} className="a-clouds">
      {ROWS.map((row, r) => (
        <div key={r} className="a-clouds__row">
          <div
            className="a-clouds__track"
            ref={(n) => {
              tracks.current[r] = n;
            }}
          >
            {[0, 1].map((copy) =>
              row.map((e) => (
                <article key={`${copy}-${e.date}`} className="a-event" aria-hidden={copy === 1 || undefined}>
                  <span className="a-event__img">
                    <Image src={img(eventPhoto(e)).src} alt="" fill sizes="240px" />
                  </span>
                  <p className="a-event__d">
                    <b>{e.day}</b>
                    <span className="a-mono">{e.month} {e.date.slice(0, 4)}</span>
                  </p>
                  <p className="a-event__k a-mono">{e.kind}</p>
                  <h3 className="a-event__t">{e.title}</h3>

                </article>
              )),
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
