"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { history, school } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { Icon, Label, Photo, hasPhoto } from "./ui";

if (typeof window !== "undefined") gsap.registerPlugin(Draggable, InertiaPlugin);

/**
 * DSTU history slider: photo cards in a draggable row (inertia + snap), the active card enlarged
 * with a warm glow, and a ruler of years underneath that moves in sync.
 */
const AUTO_MS = 4200;

export default function Legacy() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const proxy = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(Math.max(0, history.length - 2));
  const activeRef = useRef(active);
  const geo = useRef({ step: 300, offset: 0 });
  const xRef = useRef(0);

  const apply = useCallback((x: number) => {
    xRef.current = x;
    if (track.current) gsap.set(track.current, { x });
    if (ruler.current) gsap.set(ruler.current, { x });
    const { step, offset } = geo.current;
    const i = Math.max(0, Math.min(history.length - 1, Math.round((offset - x) / step)));
    if (i !== activeRef.current) {
      activeRef.current = i;
      setActive(i);
    }
  }, []);

  const xFor = (i: number) => geo.current.offset - i * geo.current.step;

  const goTo = useCallback(
    (i: number) => {
      const target = geo.current.offset - Math.max(0, Math.min(history.length - 1, i)) * geo.current.step;
      const o = { x: xRef.current };
      gsap.to(o, { x: target, duration: prefersReducedMotion() ? 0 : 1.1, ease: "expo.out", onUpdate: () => apply(o.x), overwrite: true });
      if (proxy.current) gsap.set(proxy.current, { x: target });
    },
    [apply],
  );

  useGSAP(
    () => {
      const measure = () => {
        const card = track.current!.querySelector<HTMLElement>(".c-hist__card")!;
        const w = card.offsetWidth;
        const gap = parseFloat(getComputedStyle(track.current!).columnGap || "0");
        const vw = root.current!.querySelector<HTMLElement>(".c-hist__viewport")!.offsetWidth;
        geo.current = { step: w + gap, offset: vw / 2 - w / 2 };
        root.current!.style.setProperty("--step", `${w + gap}px`);
        root.current!.style.setProperty("--cw", `${w}px`);
        apply(xFor(activeRef.current));
        gsap.set(proxy.current, { x: xRef.current });
      };
      measure();
      window.addEventListener("resize", measure);

      const [d] = Draggable.create(proxy.current, {
        type: "x",
        trigger: root.current!.querySelector(".c-hist__viewport"),
        inertia: true,
        allowNativeTouchScrolling: true,
        dragResistance: 0.05,
        edgeResistance: 0.75,
        cursor: "grab",
        activeCursor: "grabbing",
        bounds: { minX: xFor(history.length - 1), maxX: xFor(0) },
        snap: (v: number) => xFor(Math.round((geo.current.offset - v) / geo.current.step)),
        onDrag() {
          apply(this.x);
        },
        onThrowUpdate() {
          apply(this.x);
        },
        onPress() {
          gsap.killTweensOf(this.target);
        },
      });
      const updBounds = () => d.applyBounds({ minX: xFor(history.length - 1), maxX: xFor(0) });
      window.addEventListener("resize", updBounds);

      if (!prefersReducedMotion()) {
        gsap.from(gsap.utils.toArray(".c-hist__head > *", root.current), {
          y: 30,
          autoAlpha: 0,
          duration: 1.3,
          stagger: 0.08,
          ease: "expo.out",
          scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
        });
        gsap.from(".c-hist__ticks", { scaleX: 0, transformOrigin: "0 50%", duration: 2, ease: "power3.inOut", scrollTrigger: { trigger: root.current, start: "top 60%", once: true } });
        // entering: the years roll in from the left
        const o = { x: xFor(0) + 200 };
        gsap.to(o, {
          x: xFor(activeRef.current),
          duration: 2.4,
          ease: "expo.inOut",
          onUpdate: () => {
            apply(o.x);
            gsap.set(proxy.current, { x: o.x });
          },
          scrollTrigger: { trigger: root.current, start: "top 55%", once: true },
          immediateRender: false,
        });
      }
      return () => {
        window.removeEventListener("resize", measure);
        window.removeEventListener("resize", updBounds);
        d.kill();
      };
    },
    { scope: root },
  );

  useEffect(() => {
    const el = root.current?.querySelector<HTMLElement>(".c-hist__viewport");
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goTo(activeRef.current + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(activeRef.current - 1);
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [goTo]);

  /* Autoplay: advances a year every few seconds while the section is on screen. Hover, drag, focus or
     keys pause it for a while; the play/pause button stops it for good (WCAG 2.2.2). */
  const [playing, setPlaying] = useState(true);
  const playingRef = useRef(playing);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let inView = false;
    let hover = false;
    let holdUntil = 0;
    const io = new IntersectionObserver(([e]) => (inView = e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    const vp = el.querySelector<HTMLElement>(".c-hist__viewport");
    const hold = () => (holdUntil = Date.now() + 9000);
    const enter = () => (hover = true);
    const leave = () => {
      hover = false;
      holdUntil = Math.max(holdUntil, Date.now() + 2500);
    };
    vp?.addEventListener("pointerenter", enter);
    vp?.addEventListener("pointerleave", leave);
    el.addEventListener("pointerdown", hold);
    el.addEventListener("keydown", hold);
    el.addEventListener("focusin", hold);
    const t = window.setInterval(() => {
      if (!playingRef.current || !inView || hover || Date.now() < holdUntil || document.hidden || prefersReducedMotion()) return;
      goTo(activeRef.current >= history.length - 1 ? 0 : activeRef.current + 1);
    }, AUTO_MS);
    return () => {
      window.clearInterval(t);
      io.disconnect();
      vp?.removeEventListener("pointerenter", enter);
      vp?.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerdown", hold);
      el.removeEventListener("keydown", hold);
      el.removeEventListener("focusin", hold);
    };
  }, [goTo]);

  const h = history[active];
  const first = history[0].year;
  const last = history[history.length - 1].year;

  return (
    <div ref={root} className="c-hist">
      <div className="c-hist__head">
        <div>
          <Label hi="विरासत" en="Legacy · Our story" />
          <h2 className="c-h2 c-h2--xl">
            Since {school.founded.year}, <em>year by year</em>
          </h2>
        </div>
        <div className="c-hist__controls">
          <label className="c-select">
            <span className="sr-only">Jump to year</span>
            <select value={active} onChange={(e) => goTo(Number(e.target.value))}>
              {history.map((x, i) => (
                <option key={`${x.year}-${i}`} value={i}>
                  {x.year} · {x.title}
                </option>
              ))}
            </select>
            <Icon name="down" size={16} />
          </label>
          <button
            type="button"
            className={clsx("c-round c-hist__play", playing && "is-playing")}
            onClick={() => setPlaying((p) => !p)}
            aria-pressed={playing}
            aria-label={playing ? "Pause the timeline" : "Play the timeline"}
          >
            <svg viewBox="0 0 48 48" className="c-hist__ring" aria-hidden>
              <circle key={active} cx="24" cy="24" r="22" pathLength="100" style={{ animationDuration: `${AUTO_MS}ms` }} />
            </svg>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
              {playing ? <path d="M4 2.5h2.6v11H4zM9.4 2.5H12v11H9.4z" fill="currentColor" /> : <path d="M4.5 2.5l9 5.5-9 5.5z" fill="currentColor" />}
            </svg>
          </button>
          <button type="button" className="c-round" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous year">
            <Icon name="arrowL" />
          </button>
          <button type="button" className="c-round" onClick={() => goTo(active + 1)} disabled={active === history.length - 1} aria-label="Next year">
            <Icon name="arrow" />
          </button>
        </div>
      </div>

      <div className="c-hist__viewport" data-cursor="Drag" tabIndex={0} role="region" aria-roledescription="carousel" aria-label="History, drag or use arrow keys">
        <div ref={proxy} className="c-hist__proxy" aria-hidden />
        <div ref={track} className="c-hist__track">
          {history.map((x, i) => (
            <article key={`${x.year}-${i}`} className={clsx("c-hist__card", i === active && "is-active")} aria-current={i === active ? "true" : undefined} onClick={() => goTo(i)}>
              <div className="c-hist__photo">
                <Photo k={hasPhoto(x.image) ? x.image : "campus-main"} eager sizes="(min-width:1024px) 26vw, 70vw" />
                <span className="c-hist__dim" aria-hidden />
                <span className="c-hist__year">{x.year}</span>
                <Placeholder status={x.status} className="c-hist__badge" />
              </div>
            </article>
          ))}
        </div>
        <div className="c-hist__needle" aria-hidden />
        <div ref={ruler} className="c-hist__ruler" aria-hidden>
          <div className="c-hist__ticks" />
          {history.map((x, i) => (
            <span key={`${x.year}-${i}`} className={clsx("c-hist__mark", i === active && "is-active")} style={{ ["--i" as string]: i }}>
              {x.year}
            </span>
          ))}
        </div>
      </div>

      <div className="c-hist__caption" aria-live="polite">
        <span className="c-hist__count">
          {String(active + 1).padStart(2, "0")} / {String(history.length).padStart(2, "0")}
        </span>
        <h3 key={h.year} className="c-hist__title">
          <span>{h.year}</span> {h.title}
        </h3>
        <p key={`${h.year}b`} className="c-hist__body">
          {h.body}
        </p>
        <span className="c-hist__span">
          {first} — {last}
        </span>
      </div>
    </div>
  );
}
