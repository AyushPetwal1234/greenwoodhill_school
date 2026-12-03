"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { loopSegment } from "@/lib/video";
import FilmStills, { isLiteMedia, useLiteMedia } from "@/components/shared/FilmStills";
import { useLenis } from "@/components/shared/SmoothScroll";
import { img, video } from "@/content/media";
import { IClose, IPlay } from "./icons";

const STATEMENT = "Hundreds of small moments every week. One big story about growing up well. Come and be part of it.";

/** Westbourne: a statement that un-blurs word by word, then a full-bleed film with one white Play pill. */
export default function Film() {
  const root = useRef<HTMLElement>(null);
  const bg = useRef<HTMLVideoElement>(null);
  const lite = useLiteMedia();
  const overlay = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const origin = useRef({ x: 50, y: 50 });
  const lenis = useLenis();

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const words = gsap.utils.toArray<HTMLElement>(".blur-word", root.current);
      gsap.fromTo(
        words,
        { filter: "blur(14px)", opacity: 0.12, y: 12 },
        {
          filter: "blur(0px)",
          opacity: 1,
          y: 0,
          stagger: 0.12,
          ease: "power2.out",
          scrollTrigger: { trigger: ".b-statement", start: "top 78%", end: "bottom 45%", scrub: 0.6 },
        },
      );
      gsap.fromTo(
        ".film-inner",
        { scale: 1.18 },
        { scale: 1, ease: "none", scrollTrigger: { trigger: ".film", start: "top bottom", end: "bottom top", scrub: true } },
      );
      gsap.fromTo(
        ".film",
        { clipPath: "inset(0% 6% 0% 6% round 44px)" },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: ".film", start: "top bottom", end: "top 20%", scrub: true } },
      );
    },
    { scope: root },
  );

  // Background loop loads only when near the viewport.
  useEffect(() => {
    const v = bg.current;
    if (!v || prefersReducedMotion() || isLiteMedia()) return;
    // Background loop skips the film's burned-in title cards; the Play overlay shows the full film.
    const stopLoop = loopSegment(v);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!v.src) v.src = video.campus;
          v.play().catch(() => {});
        } else v.pause();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(v);
    return () => {
      io.disconnect();
      stopLoop();
    };
  }, []);

  // Circle clip grows out of the Play pill.
  useEffect(() => {
    const o = overlay.current;
    if (!open || !o) return;
    lenis?.stop();
    bg.current?.pause();
    const { x, y } = origin.current;
    gsap.fromTo(o, { clipPath: `circle(0% at ${x}px ${y}px)` }, { clipPath: `circle(150% at ${x}px ${y}px)`, duration: 0.9, ease: "expo.inOut" });
    o.querySelector("button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lenis?.start();
    };
  }, [open, lenis]);

  const openFilm = () => {
    const r = pill.current?.getBoundingClientRect();
    if (r) origin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    setOpen(true);
  };

  function close() {
    const o = overlay.current;
    if (!o) return setOpen(false);
    const { x, y } = origin.current;
    gsap.to(o, {
      clipPath: `circle(0% at ${x}px ${y}px)`,
      duration: 0.6,
      ease: "expo.in",
      onComplete: () => {
        setOpen(false);
        bg.current?.play().catch(() => {});
        pill.current?.focus();
      },
    });
  }

  const poster = img("campus-grounds");

  return (
    <section ref={root} aria-labelledby="b-film-title">
      <div className="b-statement b-wrap py-[clamp(90px,12vw,180px)]">
        <p className="b-eyebrow mb-8">The school film</p>
        <h2 id="b-film-title" className="b-display max-w-[17ch] text-[clamp(40px,6.2vw,96px)] leading-[0.95] tracking-[-0.04em]">
          {STATEMENT.split(" ").map((w, i) => (
            <span key={i} className={`blur-word ${/big|story|part/.test(w) ? "text-[var(--green)]" : ""}`}>
              {w}&nbsp;
            </span>
          ))}
        </h2>
      </div>
      <div className="film" onClick={openFilm} data-cursor="Play">
        <div className="film-inner absolute inset-0">
          <Image src={poster.src} alt="" fill sizes="100vw" className="film-poster object-cover" />
          <video ref={bg} muted loop playsInline preload="none" aria-hidden tabIndex={-1} />
          {lite && <FilmStills keys={["film-football", "film-guitar", "film-lab-pour", "film-cricket"]} />}
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(16,36,26,.15),rgba(16,36,26,.55))]" />
        <div className="absolute inset-0 grid place-items-center">
          <button ref={pill} type="button" className="film-pill" onClick={openFilm} data-cursor="Play">
            <i aria-hidden>
              <IPlay size={20} />
            </i>
            Play the campus film
          </button>
        </div>
        <p className="b-mono absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[12px] uppercase tracking-[0.14em] text-[var(--chalk)]">
          Mothrowala · Dehradun · 1 min
        </p>
      </div>

      {open && (
        <div ref={overlay} className="film-overlay" role="dialog" aria-modal="true" aria-label="Campus film" style={{ clipPath: "circle(0% at 50% 50%)" }}>
          <button type="button" className="b-round absolute right-4 top-4 z-[2] md:right-8 md:top-8" onClick={close} aria-label="Close film">
            <IClose size={22} />
          </button>
          <video
            src={video.campus}
            controls
            autoPlay
            playsInline
            className="max-h-full w-full max-w-[1400px] rounded-[20px]"
          />
        </div>
      )}
    </section>
  );
}
