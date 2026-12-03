"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import { quickAccess, school } from "@/content/school";
import { brandV2 } from "@/content/brand";
import { video } from "@/content/media";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { Icon, isFirstVisit } from "./ui";

const SealScene = dynamic(() => import("./SealScene"), { ssr: false });

/** The motto as two title lines: "Dedicated" / "to excellence." */
const [MOTTO_A, ...MOTTO_REST] = brandV2.tagline.split(" ");
const MOTTO_B = `${MOTTO_REST.join(" ").toLowerCase()}.`;

/**
 * "The Seal" hero: a real-time still life of the admissions letter being sealed in wax.
 * The copy is server-rendered and readable without JS; after mount it hides only until the
 * scene's intro (driven by the scene clock) brings it in. No WebGL → a static letter card.
 *
 * phase: rest (SSR) → pre (hidden, waiting for the scene) → live (intro running) → done
 *        rm (reduced motion: finished still) · nogl (static fallback)
 */
type Phase = "rest" | "pre" | "live" | "done" | "rm" | "nogl";

export default function SealHero() {
  const root = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("rest");
  const [mount3D, setMount3D] = useState(false);
  const [go, setGo] = useState(false);
  const [skip, setSkip] = useState(false);
  const [stamped, setStamped] = useState(false);
  const [film, setFilm] = useState(false);
  const forms = useForms();

  // decide once on the client: hide the copy for the intro, or show the finished still
  useLayoutEffect(() => {
    const rm = prefersReducedMotion();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot client decision (media query + WebGL)
    setPhase(rm ? "rm" : "pre");
    setMount3D(true);
  }, []);

  // hand-off from the preloader: start as its curtain lifts, so the stamp lands once it has gone
  useEffect(() => {
    if (phase !== "pre" || go) return;
    const timers: number[] = [];
    const fire = (ms: number) => timers.push(window.setTimeout(() => setGo(true), ms));
    const pre = document.querySelector<HTMLElement>(".c-pre");
    const waits = isFirstVisit() && !prefersReducedMotion() && !!pre;
    const onAnim = (e: AnimationEvent) => e.animationName === "c-pre-out" && fire(150);
    if (waits) {
      pre.addEventListener("animationstart", onAnim);
      fire(1700);
    } else fire(0);
    return () => {
      pre?.removeEventListener("animationstart", onAnim);
      timers.forEach(clearTimeout);
    };
  }, [phase, go]);

  // safety: never leave the copy hidden if the scene is slow to start
  useEffect(() => {
    if (phase !== "pre" || !go) return;
    const t = window.setTimeout(() => {
      setSkip(true);
      setPhase("done");
    }, 6000);
    return () => clearTimeout(t);
  }, [phase, go]);

  const onReady = useCallback(() => setPhase((p) => (p === "pre" ? "live" : p)), []);
  const onCopyDone = useCallback(() => setPhase((p) => (p === "live" ? "done" : p)), []);
  const onStamp = useCallback(() => setStamped(true), []);
  const onFail = useCallback(() => {
    setSkip(true);
    setPhase("nogl");
  }, []);

  return (
    <div ref={root} id="top" className={`c-sh is-${phase}`}>
      <div className="c-sh__stage">
        {mount3D && phase !== "nogl" && (
          <SealScene rootRef={root} copyRef={copy} footRef={foot} reduced={phase === "rm"} go={go || phase === "rm"} skip={skip} onReady={onReady} onStamp={onStamp} onCopyDone={onCopyDone} onFail={onFail} />
        )}
        <div className="c-sh__top" aria-hidden />

        {/* static stand-in, shown only if WebGL is unavailable */}
        <div className="c-sh__still" aria-hidden>
          <div className="c-sh__letter">
            <p className="c-sh__letter-caps">
              {school.name} · {school.city}
            </p>
            <p className="c-sh__letter-big">
              <em>Admissions</em>
              <span>{school.admissionsOpen}</span>
              <small>Open</small>
            </p>
            <div className="c-sh__wax">
              <span>GH</span>
            </div>
            <p className="c-sh__letter-foot">
              {school.name}, {school.city} · Est. {school.founded.month} {school.founded.year}
            </p>
          </div>
        </div>

        <div className="c-sh__copy">
          <div ref={copy} className="c-sh__copy-in">
            <p className="c-sh__eyebrow" data-in="rise" data-t="1.7">
              Since {school.founded.year} · {school.board} · {school.grades}
            </p>
            <h1 className="c-sh__title">
              <span className="c-sh__ln">
                <span data-in="mask" data-t="1.78" data-d="1.2">
                  {MOTTO_A}
                </span>
              </span>{" "}
              <span className="c-sh__ln">
                <em data-in="mask" data-t="1.92" data-d="1.2" data-sweep>
                  {MOTTO_B}
                </em>
              </span>
            </h1>
            <p className="c-sh__lede" data-in="rise" data-t="2.12">
              At Mothrowala, {school.city}, since {school.founded.month} {school.founded.year}. ICSE and ISC, Playgroup to Class XII: a foundation for learning, a future of possibilities.
            </p>
            <div className="c-sh__ctas">
              <button type="button" className="c-btn c-btn--orange" aria-haspopup="dialog" onClick={() => forms.open("admission")} data-in="rise" data-t="2.24">
                Begin admission <small>{school.admissionsOpen}</small>
                <Icon name="arrow" size={18} />
              </button>
              <a href="#leadership" className="c-btn c-btn--gold" data-in="rise" data-t="2.31">
                Meet our leadership
              </a>
              <button type="button" className="c-link" aria-haspopup="dialog" onClick={() => forms.open("visit")} data-in="rise" data-t="2.38">
                Book a visit
              </button>
            </div>
          </div>
        </div>

        <p className={`c-sh__hint ${stamped ? "is-gone" : ""}`} aria-hidden data-in="fade" data-t="3.3" data-d="0.8">
          <span className="c-sh__hint-dot" />
          <span className="c-sh__hint-fine">Click the desk to set a seal</span>
          <span className="c-sh__hint-touch">Tap the desk to set a seal</span>
        </p>
      </div>

      <div ref={foot} className="c-sh__foot" data-in="fade" data-t="2.55" data-d="1.1">
        <nav className="c-sh__qa" aria-label="Quick access">
          {quickAccess.map((q) => (
            <a key={q.label} href={q.href} className="c-sh__qa-item">
              <Icon name={q.icon} size={16} />
              <span>{q.label}</span>
            </a>
          ))}
        </nav>
        <button type="button" className="c-sh__film" data-cursor="Play" onClick={() => setFilm(true)}>
          <span className="c-sh__film-dot">
            <Icon name="play" size={14} />
          </span>
          Campus film
        </button>
      </div>

      {film && <FilmModal onClose={() => setFilm(false)} />}
    </div>
  );
}

function FilmModal({ onClose }: { onClose: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    btn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [onClose]);
  return (
    <div className="c-film" role="dialog" aria-modal="true" aria-label="Campus film" onClick={onClose}>
      <video src={video.campus} controls autoPlay playsInline className="c-film__video" onClick={(e) => e.stopPropagation()} />
      <button ref={btn} type="button" className="c-round c-film__close" onClick={onClose} aria-label="Close film">
        <Icon name="close" />
      </button>
    </div>
  );
}
