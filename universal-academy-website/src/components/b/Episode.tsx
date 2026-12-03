"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { gsap, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import Placeholder from "@/components/shared/Placeholder";
import { events, school, thisWeek } from "@/content/school";
import { brand, img } from "@/content/media";
import { IMute, IPause, IPlay, IReplay, ISound, ISpark } from "./icons";

/* 0–4 s title card · six days × 8 s · 52–60 s "Coming up" */
const INTRO = 4;
const DAY = 8;
const TOTAL = 60;
const OUTRO_AT = INTRO + DAY * thisWeek.days.length; // 52

const PALETTE = [
  { bg: "linear-gradient(160deg,#fbf6ea,#f3e9d8)", fg: "var(--ink)", b1: "var(--green-d)", b2: "var(--sun)" },
  { bg: "linear-gradient(160deg,#f4f8fa,#e1ebf0)", fg: "var(--ink)", b1: "var(--sage)", b2: "var(--green)" },
  { bg: "linear-gradient(160deg,#f6f9f7,#dfe9e2)", fg: "var(--ink)", b1: "var(--sand)", b2: "var(--green-d)" },
  { bg: "linear-gradient(160deg,#fbf6ea,#f3e9d8)", fg: "var(--ink)", b1: "var(--mist)", b2: "var(--green)" },
  { bg: "linear-gradient(160deg,#f4f8fa,#e1ebf0)", fg: "var(--ink)", b1: "var(--green-d)", b2: "var(--sand)" },
  { bg: "linear-gradient(160deg,#f6f9f7,#dfe9e2)", fg: "var(--ink)", b1: "var(--sun)", b2: "var(--green)" },
];
/** The week is a sample built from the school's real activities (see thisWeek.note), so every day carries a badge. */
const SAMPLE_WEEK = /sample|illustrative/i.test(thisWeek.note);

const CHAPTERS = [
  { label: "Intro", short: "Intro", t: 0 },
  ...thisWeek.days.map((d, i) => ({ label: `${d.day} · ${d.date}`, short: d.day, t: INTRO + i * DAY })),
  { label: "Coming up", short: "Next", t: OUTRO_AT },
];
/** "Coming up" lists the dates after the episode's last day (the end of `thisWeek.range`, e.g. "5 Dec 2026"). */
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEK_END = (() => {
  const m = thisWeek.range.match(/(\d{1,2})\s+([A-Z][a-z]{2})\s+(\d{4})\s*$/);
  const mo = m ? MON.indexOf(m[2]) + 1 : 0;
  return m && mo ? `${m[3]}-${String(mo).padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
})();
const UPCOMING = events.filter((e) => e.date > WEEK_END).slice(0, 3);
const EV_COLORS = ["var(--sand)", "var(--mist)", "var(--sage)"];

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function Episode() {
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const userPaused = useRef(false);
  const begun = useRef(false);
  const scrub = useRef({ on: false, resume: false });

  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(true);

  const chapter = CHAPTERS.reduce((acc, c, i) => (time >= c.t ? i : acc), 0);

  const sync = useCallback(() => {
    const tl = tlRef.current;
    if (!tl) return;
    const p = tl.progress();
    if (fill.current) fill.current.style.transform = `scaleX(${p})`;
    if (knob.current) knob.current.style.left = `${p * 100}%`;
    setTime(Math.min(TOTAL, Math.floor(tl.time())));
  }, []);

  useGSAP(
    () => {
      const root = stage.current;
      if (!root) return;
      const q = gsap.utils.selector(root);
      const scenes = q(".ep-scene");
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "expo.out" },
        onUpdate: sync,
        onComplete: () => {
          setPlaying(false);
          setEnded(true);
        },
      });

      /* ── Title card ── */
      const intro = scenes[0];
      const stripes = intro.querySelectorAll(".ep-intro-stripes i");
      tl.fromTo(stripes, { yPercent: 100 }, { yPercent: 0, duration: 0.5, stagger: 0.05, ease: "expo.out" }, 0)
        .to(stripes, { yPercent: -100, duration: 0.55, stagger: 0.05, ease: "expo.in" }, 0.55)
        .fromTo(
          intro.querySelectorAll(".ep-intro-big > span"),
          { yPercent: 120, rotation: 10, autoAlpha: 0 },
          { yPercent: 0, rotation: 0, autoAlpha: 1, duration: 0.8, stagger: 0.14, ease: "back.out(1.8)" },
          1.0,
        )
        .fromTo(
          intro.querySelectorAll(".ep-tag"),
          { scale: 0, autoAlpha: 0 },
          { scale: 1, autoAlpha: 1, duration: 0.5, stagger: 0.1, ease: "back.out(3)" },
          1.7,
        )
        .fromTo(
          intro.querySelector(".ep-crest"),
          { rotation: -200, scale: 0 },
          { rotation: 0, scale: 1, duration: 1, ease: "elastic.out(1, 0.5)" },
          1.9,
        );

      /* ── Reveal helper: clip wipe led by two colour bands ── */
      const wipeIn = (scene: Element, t: number) => {
        const bands = scene.querySelectorAll(":scope > .ep-band");
        tl.fromTo(scene, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "expo.inOut" }, t)
          .fromTo(bands[1], { xPercent: 0 }, { xPercent: 101, duration: 0.6, ease: "expo.inOut" }, t + 0.3)
          .fromTo(bands[0], { xPercent: 0 }, { xPercent: 101, duration: 0.6, ease: "expo.inOut" }, t + 0.45);
      };

      /* ── Days ── */
      thisWeek.days.forEach((d, i) => {
        const s = scenes[i + 1];
        const t0 = INTRO + i * DAY;
        wipeIn(s, t0);
        const cap = s.querySelector(".ep-cap")!;
        const split = SplitText.create(cap, { type: "words,chars" });
        const typeStart = t0 + 1.8;
        const typeEnd = typeStart + split.chars.length * 0.032;
        tl.fromTo(
          s.querySelector(".ep-bgnum"),
          { xPercent: 40, autoAlpha: 0 },
          { xPercent: 0, autoAlpha: 0.35, duration: 1.2 },
          t0 + 0.7,
        )
          .to(s.querySelector(".ep-bgnum"), { xPercent: -10, duration: 6, ease: "none" }, t0 + 1.9)
          .fromTo(
            s.querySelector(".ep-dayname"),
            { scale: 2.8, rotation: -18, autoAlpha: 0 },
            { scale: 1, rotation: -4, autoAlpha: 1, duration: 0.55, ease: "back.out(2.2)" },
            t0 + 0.72,
          )
          .fromTo(s.querySelector(".ep-body"), { y: 14 }, { y: 0, duration: 0.7, ease: "elastic.out(1.3, 0.25)" }, t0 + 1.05)
          .fromTo(
            s.querySelector(".ep-photo"),
            { scale: 0.3, rotation: 16, yPercent: 18, autoAlpha: 0 },
            { scale: 1, rotation: i % 2 ? 3 : -3, yPercent: 0, autoAlpha: 1, duration: 1.1, ease: "elastic.out(1, 0.6)" },
            t0 + 0.95,
          )
          .fromTo(s.querySelector(".ep-photo-in img"), { scale: 1 }, { scale: 1.16, duration: DAY - 0.9, ease: "none" }, t0 + 0.9)
          .fromTo(
            s.querySelector(".ep-date"),
            { scale: 1.9, rotation: 24, autoAlpha: 0 },
            { scale: 1, rotation: 0, autoAlpha: 1, duration: 0.45, ease: "back.out(3)" },
            t0 + 1.45,
          )
          .fromTo(
            split.chars,
            { autoAlpha: 0, y: "0.25em" },
            { autoAlpha: 1, y: 0, duration: 0.16, stagger: 0.032, ease: "power2.out" },
            typeStart,
          )
          .fromTo(
            s.querySelector(".ep-who"),
            { scale: 0, rotation: -24, autoAlpha: 0 },
            { scale: 1, rotation: 0, autoAlpha: 1, duration: 0.6, ease: "back.out(3)" },
            typeEnd + 0.15,
          );
        const badge = s.querySelector(".ep-badge");
        if (badge) tl.fromTo(badge, { scale: 0 }, { scale: 1, duration: 0.4, ease: "back.out(3)" }, typeEnd + 0.4);
      });

      /* ── Coming up ── */
      const out = scenes[scenes.length - 1];
      wipeIn(out, OUTRO_AT);
      tl.fromTo(
        out.querySelector(".ep-outro-h"),
        { scale: 2.4, rotation: -12, autoAlpha: 0 },
        { scale: 1, rotation: 0, autoAlpha: 1, duration: 0.6, ease: "back.out(2)" },
        OUTRO_AT + 0.75,
      )
        .fromTo(
          out.querySelectorAll(".ep-ev"),
          { y: 90, rotation: -10, autoAlpha: 0 },
          { y: 0, rotation: (k: number) => [-2, 1.5, -1][k] ?? 0, autoAlpha: 1, duration: 0.9, stagger: 0.2, ease: "back.out(1.7)" },
          OUTRO_AT + 1.4,
        )
        .fromTo(
          out.querySelector(".ep-outro-sticker"),
          { scale: 0, rotation: -40 },
          { scale: 1, rotation: 0, duration: 0.8, ease: "elastic.out(1, 0.5)" },
          OUTRO_AT + 3.4,
        )
        .set({}, {}, TOTAL);

      // Poster frame: the composed title card sits behind the play button until playback starts.
      tl.seek(3.6, true);
      tlRef.current = tl;
      return () => {
        tl.kill();
        tlRef.current = null;
      };
    },
    { scope: stage },
  );

  const play = useCallback(() => {
    const tl = tlRef.current;
    if (!tl) return;
    if (tl.progress() >= 1 || !begun.current) tl.restart();
    else tl.play();
    begun.current = true;
    setPlaying(true);
    setStarted(true);
    setEnded(false);
  }, []);

  const pause = useCallback(() => {
    tlRef.current?.pause();
    setPlaying(false);
  }, []);

  const toggle = () => {
    if (playing) {
      userPaused.current = true;
      pause();
    } else {
      userPaused.current = false;
      play();
    }
  };

  // Auto-play muted when half in view, pause when it leaves.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const reduced = prefersReducedMotion();
    const io = new IntersectionObserver(
      ([e]) => {
        const tl = tlRef.current;
        if (!tl) return;
        if (e.intersectionRatio >= 0.5) {
          if (!reduced && !userPaused.current && tl.paused() && tl.progress() < 1) play();
        } else if (!tl.paused()) {
          pause();
        }
      },
      { threshold: [0, 0.5] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [play, pause]);

  const seekRatio = (clientX: number) => {
    const tl = tlRef.current;
    const r = track.current?.getBoundingClientRect();
    if (!tl || !r) return;
    tl.progress(Math.min(1, Math.max(0, (clientX - r.left) / r.width)));
    begun.current = true;
    sync();
    setStarted(true);
    setEnded(false);
  };

  const goChapter = (t: number) => {
    const tl = tlRef.current;
    if (!tl) return;
    setStarted(true);
    setEnded(false);
    begun.current = true;
    if (prefersReducedMotion()) {
      tl.seek(Math.min(TOTAL - 0.01, t + (t === OUTRO_AT ? 6 : 5)));
      sync();
      return;
    }
    tl.seek(t);
    sync();
    userPaused.current = false;
    play();
  };

  const onKey = (e: React.KeyboardEvent) => {
    const tl = tlRef.current;
    if (!tl) return;
    let t = tl.time();
    if (e.key === "ArrowRight") t += 5;
    else if (e.key === "ArrowLeft") t -= 5;
    else if (e.key === "Home") t = 0;
    else if (e.key === "End") t = TOTAL;
    else return;
    e.preventDefault();
    begun.current = true;
    tl.seek(Math.min(TOTAL, Math.max(0, t)));
    sync();
    setStarted(true);
  };

  const crest = brand.crest;

  return (
    <div>
      <div
        ref={stage}
        className="ep-stage"
        onClick={toggle}
        data-cursor={playing ? "Pause" : "Watch"}
        role="group"
        aria-roledescription="animated episode"
        aria-label={`This Week at School, episode ${thisWeek.week}, ${thisWeek.range}`}
      >
        {/* Title card */}
        <div className="ep-scene ep-intro">
          <div className="ep-intro-stripes" aria-hidden>
            {["var(--green)", "var(--sage)", "var(--sand)", "var(--mist)", "var(--sun)", "#0b4a32"].map((c) => (
              <i key={c} style={{ background: c }} />
            ))}
          </div>
          <div className="relative">
            <p className="ep-intro-big">
              <span>This week</span>
              <span>
                at <span className="hl">{school.short}</span>
              </span>
            </p>
            <div className="ep-intro-meta">
              <span className="ep-tag" style={{ background: "var(--sun)", color: "var(--ink)", borderColor: "var(--sun)" }}>
                Episode {thisWeek.week}
              </span>
              <span className="ep-tag">{thisWeek.range}</span>
            </div>
          </div>
          <Image src={crest.src} width={crest.width} height={crest.height} alt="" className="ep-crest" sizes="120px" />
        </div>

        {/* Days */}
        {thisWeek.days.map((d, i) => {
          const m = img(d.image);
          const c = PALETTE[i];
          return (
            <div
              key={d.day}
              className="ep-scene ep-day"
              style={{ "--bg": c.bg, "--fg": c.fg, "--band": c.b1, "--band2": c.b2 } as React.CSSProperties}
              aria-hidden={chapter !== i + 1}
            >
              <span className="ep-band" />
              <span className="ep-band" />
              <span className="ep-bgnum" aria-hidden>
                0{i + 1}
              </span>
              <div className="ep-body absolute inset-0">
                <div className="ep-photo">
                  <div className="ep-photo-in">
                    <Image src={m.src} alt={m.alt} fill sizes="(min-width: 1024px) 460px, 86vw" />
                  </div>
                </div>
                <div className="ep-copy">
                  <span className="ep-dayname">{d.day.toUpperCase()}!</span>
                  <br />
                  <span className="ep-date">
                    {d.day} · {d.date}
                  </span>
                  <p className="ep-cap">{d.title}</p>
                  <span className="ep-who">
                    <ISpark size={14} />
                    {d.who}
                  </span>
                </div>
              </div>
              {SAMPLE_WEEK && <Placeholder status="sample" label="Sample week" className="ep-badge" />}
            </div>
          );
        })}

        {/* Coming up */}
        <div className="ep-scene ep-outro" style={{ "--band": "var(--green-d)", "--band2": "var(--sage)" } as React.CSSProperties}>
          <span className="ep-band" />
          <span className="ep-band" />
          <p className="ep-outro-h">
            Coming
            <br />
            up next
          </p>
          <span className="ep-outro-sticker">See you next week ✶</span>
          <div className="ep-outro-cards">
            {UPCOMING.map((e, k) => (
              <div key={e.date} className="ep-ev" style={{ "--c": EV_COLORS[k] } as React.CSSProperties}>
                <div className="ep-ev-date">
                  <b>{e.day}</b>
                  <span>{e.month}</span>
                </div>
                <div className="ep-ev-body">
                  <strong>{e.title}</strong>
                  <span>{e.detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="ep-hud" aria-hidden>
          <span>
            <span className="b-live" /> {school.short} · This week · Ep {thisWeek.week}
          </span>
          <span>{CHAPTERS[chapter].label}</span>
        </div>

        <div className="ep-poster" data-hide={started}>
          <span className="ep-bigplay" aria-hidden>
            <IPlay size={44} />
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-7 space-y-4">
        <div className="ep-controls">
          <button
            type="button"
            className="b-round"
            style={{ width: 52, height: 52, background: "var(--orange)", color: "#fff", border: 0 }}
            onClick={toggle}
            aria-label={playing ? "Pause episode" : ended ? "Replay episode" : "Play episode"}
          >
            {playing ? <IPause size={22} /> : ended ? <IReplay size={22} /> : <IPlay size={22} />}
          </button>
          <span className="b-mono min-w-[92px] text-[13px] tabular-nums text-[var(--muted)]">
            {fmt(time)} / {fmt(TOTAL)}
          </span>
          <div
            ref={track}
            className="ep-track"
            role="slider"
            tabIndex={0}
            aria-label="Episode position"
            aria-valuemin={0}
            aria-valuemax={TOTAL}
            aria-valuenow={time}
            aria-valuetext={`${fmt(time)} of 1:00, ${CHAPTERS[chapter].label}`}
            data-cursor="Scrub"
            onKeyDown={onKey}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const tl = tlRef.current;
              scrub.current = { on: true, resume: !!tl && !tl.paused() };
              tl?.pause();
              seekRatio(e.clientX);
            }}
            onPointerMove={(e) => scrub.current.on && seekRatio(e.clientX)}
            onPointerUp={() => {
              const s = scrub.current;
              scrub.current = { on: false, resume: false };
              if (s.resume) tlRef.current?.play();
            }}
          >
            <div className="ep-track-rail">
              <div ref={fill} className="ep-track-fill" />
            </div>
            {CHAPTERS.slice(1).map((c) => (
              <i key={c.t} className="ep-track-tick" style={{ left: `${(c.t / TOTAL) * 100}%` }} />
            ))}
            <div ref={knob} className="ep-knob" />
          </div>
          <button
            type="button"
            className="b-round"
            style={{ width: 46, height: 46 }}
            onClick={() => setMuted((m) => !m)}
            aria-pressed={!muted}
            aria-label={muted ? "Sound off. The demo episode has no soundtrack yet" : "Sound on"}
          >
            {muted ? <IMute size={20} /> : <ISound size={20} />}
          </button>
        </div>
        <div className="ep-chips" role="group" aria-label="Chapters">
          {CHAPTERS.map((c, i) => (
            <button key={c.t} type="button" className="ep-chip" aria-current={i === chapter} onClick={() => goChapter(c.t)}>
              {i > 0 && i <= thisWeek.days.length ? thisWeek.days[i - 1].day : c.label}
              {i > 0 && i <= thisWeek.days.length && <span className="font-medium opacity-80">{thisWeek.days[i - 1].title}</span>}
              <small>{fmt(c.t)}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
