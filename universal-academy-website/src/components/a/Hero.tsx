"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { campusStops, quickAccess, school } from "@/content/school";
import { img, video } from "@/content/media";
import { gsap, ScrollTrigger, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { loopSegment } from "@/lib/video";
import { preload } from "react-dom";
import { isLiteMedia } from "@/components/shared/FilmStills";
import { useLenis } from "@/components/shared/SmoothScroll";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { afterLoadIdle, hasWebGL, isFirstVisit, isLowEnd, RIDE_QUERY, sceneTier, useLowEnd, useMedia, useWebGL } from "./hooks";
import type { Ride } from "./campus/CampusScene";
import Icon from "./Icons";

const CampusScene = dynamic(() => import("./campus/CampusScene"), { ssr: false, loading: () => null });

const STOP_PHOTO: Record<string, string> = {
  gate: "campus-main",
  blocks: "class-writing",
  labs: "lab-chemistry",
  library: "library",
  field: "sport-cricket",
  kg: "kg-room",
  stage: "stage-wide",
  valley: "campus-grounds",
};
const N = campusStops.length;
/**
 * Pre-rendered first frame of the 3D scene (same camera, light and framing): the hero poster and LCP image.
 * Desktop 1920/2560 wide (16:9, matches the canvas exactly); phones get a 900×1600 portrait render.
 */
const STILL = {
  desktop: "/media/a/hero-still-1920.webp",
  desktopSet: "/media/a/hero-still-1920.webp 1920w, /media/a/hero-still-2560.webp 2560w",
  mobile: "/media/a/hero-still-900.webp",
  mobileMQ: "(max-width: 767px)",
  alt: "An illustrated model of the Greenwood Hills School campus in Dehradun, with the hills behind",
};
const pad = (n: number) => String(n).padStart(2, "0");

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const ride = useRef<Ride>({ progress: 0, go: 0 });
  const reveal = useRef<(() => void) | null>(null);
  const trig = useRef<ScrollTrigger | null>(null);
  const lastStop = useRef(0);
  const pinEls = useRef<(HTMLElement | null)[]>([]);
  const [sceneOn, setSceneOn] = useState(false);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const [stop, setStop] = useState(0);
  const [touring, setTouring] = useState(false);
  const lenis = useLenis();
  const forms = useForms();
  const rideMQ = useMedia(RIDE_QUERY, true);
  const webgl = useWebGL();
  const lowEnd = useLowEnd();
  const film = !rideMQ || !webgl || lowEnd;
  const [tier, setTier] = useState<"high" | "low">("high");
  const [pageVisible, setPageVisible] = useState(true);

  // The poster is the only thing on the critical path.
  preload(STILL.desktop, { as: "image", imageSrcSet: STILL.desktopSet, imageSizes: "100vw", fetchPriority: "high", media: "(min-width: 768px)" });
  preload(STILL.mobile, { as: "image", fetchPriority: "high", media: STILL.mobileMQ });

  // Pause rendering while the tab is hidden.
  useEffect(() => {
    const on = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);

  // Film fallback (phones, reduced motion, no WebGL): load the campus film only when it is used.
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    // Wide screens without WebGL get the film; phones, data saver, low memory and reduced motion keep the still.
    if (film && !isLiteMedia() && !isLowEnd() && !prefersReducedMotion() && window.matchMedia("(min-width: 1024px)").matches) {
      // Loop only the clean part of the film: its burned-in titles would clash with the hero copy.
      const stopLoop = loopSegment(v);
      if (!v.src) v.src = video.campus;
      if (!prefersReducedMotion()) v.play().catch(() => {});
      return stopLoop;
    }
    v.pause();
  }, [film]);

  // Pause the WebGL loop when the hero is off-screen.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Stop the tour if the visitor takes over the scroll.
  useEffect(() => {
    if (!touring) return;
    const stopTour = () => setTouring(false);
    window.addEventListener("wheel", stopTour, { passive: true });
    window.addEventListener("touchstart", stopTour, { passive: true });
    window.addEventListener("keydown", stopTour);
    return () => {
      window.removeEventListener("wheel", stopTour);
      window.removeEventListener("touchstart", stopTour);
      window.removeEventListener("keydown", stopTour);
    };
  }, [touring]);

  useGSAP(
    () => {
      const reduced = prefersReducedMotion();
      const delay = isFirstVisit() && !reduced ? 1.0 : 0.15;

      // Entrance (all modes)
      if (!reduced) {
        gsap.from(".a-hero__intro > *", { autoAlpha: 0, y: 34, duration: 1.3, ease: "expo.out", stagger: 0.09, delay: delay + 0.15 });
        gsap.from(".a-hero__hud > *", { autoAlpha: 0, y: 20, duration: 1.2, ease: "expo.out", stagger: 0.1, delay: delay + 0.5 });
      }

      const mm = gsap.matchMedia();
      mm.add(RIDE_QUERY, () => {
        if (!hasWebGL() || isLowEnd()) return;
        const words = gsap.utils.toArray<HTMLElement>(".a-word");
        const chars = words.map((w) => SplitText.create(w.querySelector(".a-word__t"), { type: "chars", charsClass: "a-ch" }).chars);
        const caps = words.map((w) => w.querySelector(".a-word__c"));
        gsap.set(words.slice(1), { opacity: 1 });
        // Headline rises with the camera's descent (falls back to a timer if 3D is slow). It animates the word's
        // wrapper, never the letters, so it can't fight the scroll timeline if the visitor is already riding.
        const rise = gsap.fromTo(
          ".a-word.is-first .a-word__t",
          { yPercent: 28, autoAlpha: 0, clipPath: "inset(0% 100% 0% 0%)" },
          { yPercent: 0, autoAlpha: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 1.9, ease: "expo.out", paused: true, immediateRender: true },
        );
        reveal.current = () => {
          if (rise.progress() === 0 && !rise.isActive()) rise.play();
        };
        const fallback = window.setTimeout(() => reveal.current?.(), (delay + 2.6) * 1000);

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "+=640%",
            pin: stage.current,
            scrub: 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              ride.current.progress = self.progress;
              const s = Math.round(self.progress * (N - 1));
              if (s !== lastStop.current) {
                lastStop.current = s;
                setStop(s);
              }
            },
          },
        });
        trig.current = tl.scrollTrigger ?? null;

        tl.to(".a-hero__intro", { autoAlpha: 0, y: -50, duration: 0.3, ease: "power2.in" }, 0.02)
          .to(".a-words__in", { y: () => window.innerHeight * 0.13, duration: 0.34, ease: "power2.inOut" }, 0.02)
          .fromTo(caps[0], { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.15 }, 0.24)
          .to(".a-hero__scrollcue", { autoAlpha: 0, duration: 0.1 }, 0.02)
          .to(".a-hero__halo", { autoAlpha: 0, duration: 0.3 }, 0.02);

        for (let i = 0; i < N - 1; i++) {
          tl.to(chars[i], { yPercent: -70, autoAlpha: 0, filter: "blur(6px)", stagger: 0.012, duration: 0.14, ease: "power2.in" }, i + 0.3)
            .to(caps[i], { autoAlpha: 0, y: -10, duration: 0.12 }, i + 0.3)
            .fromTo(
              chars[i + 1],
              { yPercent: 80, autoAlpha: 0, filter: "blur(6px)" },
              { yPercent: 0, autoAlpha: 1, filter: "blur(0px)", stagger: 0.014, duration: 0.2, ease: "power3.out" },
              i + 0.52,
            )
            .fromTo(caps[i + 1], { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.14 }, i + 0.62);
        }
        tl.to({}, { duration: 0.3 }, N - 1);

        // three.js / R3F load only after the poster has painted, the window has loaded and the page is idle
        // (and after the preloader on a first visit).
        let cancelIdle = () => {};
        const t = window.setTimeout(() => {
          cancelIdle = afterLoadIdle(() => {
            setTier(sceneTier());
            setSceneOn(true);
          });
        }, delay * 1000);
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
        return () => {
          window.clearTimeout(t);
          cancelIdle();
          window.clearTimeout(fallback);
          reveal.current = null;
          trig.current = null;
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // Canvas is drawn over the identical still: fade it in, then start the fly-in and the headline together.
  const onSceneReady = () => {
    setReady(true);
    window.setTimeout(() => {
      if ((window as unknown as { __aHold?: boolean }).__aHold) return;
      ride.current.go = 1;
      reveal.current?.();
    }, 450);
  };

  const toggleTour = () => {
    const s = trig.current;
    if (!s) return;
    if (touring) {
      lenis?.scrollTo(window.scrollY, { immediate: true });
      setTouring(false);
      return;
    }
    const from = window.scrollY < s.end - 10 ? window.scrollY : s.start;
    const remaining = s.end - from;
    const duration = Math.max(4, (remaining / (s.end - s.start)) * 34);
    setTouring(true);
    if (lenis) {
      if (from !== window.scrollY) lenis.scrollTo(from, { immediate: true });
      lenis.scrollTo(s.end, { duration, easing: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2), onComplete: () => setTouring(false) });
    } else {
      window.scrollTo({ top: s.end, behavior: "smooth" });
      window.setTimeout(() => setTouring(false), 1500);
    }
  };

  return (
    <section ref={root} id="top" className={clsx("a-hero", film ? "is-film" : "is-ride", ready && "is-ready")} data-a-theme="dark" aria-label={school.fullName}>
      <div ref={stage} className="a-hero__stage">
        <div className="a-hero__media">
          <picture>
            <source media={STILL.mobileMQ} srcSet={STILL.mobile} width={900} height={1600} type="image/webp" />
            {/* art-directed, pre-sized poster (next/image has no <picture> sources) */}
            <img
              src={STILL.desktop}
              srcSet={STILL.desktopSet}
              sizes="100vw"
              width={1920}
              height={1080}
              alt={STILL.alt}
              fetchPriority="high"
              decoding="sync"
              className="a-hero__poster"
            />
          </picture>
          {film && <video ref={vid} className="a-hero__video" muted loop playsInline autoPlay={false} preload="none" aria-hidden />}
          {!film && sceneOn && (
            <div className="a-hero__gl">
              <CampusScene ride={ride} running={visible && pageVisible} onReady={onSceneReady} pinEls={pinEls} tier={tier} />
            </div>
          )}
          {!film && (
            <div className="a-pins" aria-hidden>
              {campusStops.map((s, i) => (
                <div
                  key={s.id}
                  className="a-pinw"
                  ref={(el) => {
                    pinEls.current[i] = el;
                  }}
                >
                  <div className={clsx("a-pin", i === stop && "is-active")}>
                    <span className="a-pin__n">{s.n}</span>
                    <span className="a-pin__t">{s.title}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="a-hero__halo" aria-hidden />
          <div className="a-hero__veil" aria-hidden />
        </div>

        {/* Giant headline word per stop (Zlín) */}
        <div className="a-words" aria-hidden>
          <div className="a-words__in">
            {campusStops.map((s, i) => (
              <div key={s.id} className={clsx("a-word", i === 0 && "is-first")}>
                <span className="a-word__t">{s.title}</span>
                <span className="a-word__c">
                  <b>{s.n}</b> {s.caption}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="a-hero__intro">
          <p className="a-hero__label">
            <span className="a-dot" aria-hidden /> Admissions open {school.admissionsOpen} · {school.board} · {school.grades}
          </p>
          <h1 className="a-hero__h1">
            Rooted in the Doon. <em>Dedicated to excellence.</em>
          </h1>
          <div className="a-hero__ctas">
            <button type="button" className="a-btn a-btn--primary" aria-haspopup="dialog" onClick={() => forms.open("admission")}>
              <span className="a-btn__t">Apply for {school.admissionsOpen}</span>
              <span className="a-btn__i" aria-hidden>
                <Icon name="arrow" size={16} />
              </span>
            </button>
            <button type="button" className="a-btn a-btn--glass" aria-haspopup="dialog" onClick={() => forms.open("visit")}>
              <span className="a-btn__t">Book a visit</span>
              <span className="a-btn__i" aria-hidden>
                <Icon name="arrowUR" size={16} />
              </span>
            </button>
          </div>
          <nav className="a-chips" aria-label="Quick access">
            {quickAccess.map((q) => (
              <a key={q.label} href={q.href} className="a-chip">
                <Icon name={q.icon} size={15} />
                {q.label}
              </a>
            ))}
          </nav>
        </div>

        {!film && (
          <div className="a-hero__hud">
            <p className="a-hero__scrollcue">
              <span aria-hidden /> Scroll to ride through the campus
            </p>
            <button type="button" className={clsx("a-tour", touring && "is-on")} onClick={toggleTour} aria-pressed={touring} aria-label={touring ? "Pause the campus tour" : "Start the campus tour"}>
              <svg viewBox="0 0 120 120" className="a-tour__ring" aria-hidden>
                <defs>
                  <path id="a-tour-path" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
                </defs>
                <text>
                  <textPath href="#a-tour-path">Campus tour · Ride the valley · Campus tour · Ride the valley ·</textPath>
                </text>
              </svg>
              <span className="a-tour__core">
                <Icon name={touring ? "pause" : "play"} size={18} />
              </span>
            </button>
            <div className="a-progress" aria-live="polite">
              <p className="a-progress__n">
                <span>{pad(stop + 1)}</span>
                <i>/ {pad(N)}</i>
              </p>
              <ol className="a-progress__ticks" aria-hidden>
                {campusStops.map((s, i) => (
                  <li key={s.id} className={clsx(i === stop && "is-on", i < stop && "is-past")} />
                ))}
              </ol>
              <p className="a-progress__t">{campusStops[stop].title}</p>
            </div>
          </div>
        )}
      </div>

      {/* Phones / reduced motion: the stops as a native swipe row */}
      <div className="a-stops" id="campus-stops">
        <div className="a-stops__head">
          <p className="a-label a-label--light">
            <span className="a-label__n">01</span>
            <span className="a-label__rule" aria-hidden />
            <span>The campus in eight stops</span>
          </p>
        </div>
        <ul className="a-stops__row">
          {campusStops.map((s) => {
            const m = img(STOP_PHOTO[s.id]);
            return (
              <li key={s.id} className="a-stopcard">
                <div className="a-stopcard__img">
                  <Image src={m.src} alt={m.alt} fill sizes="(max-width: 1023px) 78vw, 30vw" />
                </div>
                <p className="a-stopcard__n">{s.n}</p>
                <p className="a-stopcard__t">{s.title}</p>
                <p className="a-stopcard__c">{s.caption}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
