"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { img, video } from "@/content/media";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { loopSegment } from "@/lib/video";
import FilmStills, { isLiteMedia, useLiteMedia } from "@/components/shared/FilmStills";
import Icon from "./Icons";
import Modal from "./Modal";
import { GridLines } from "./ui";

/** Full-bleed campus film with a centred white Play pill (Westbourne) that opens a custom player. */
export default function Film() {
  const ref = useRef<HTMLElement>(null);
  const bg = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const poster = img("campus-sportsday");
  const lite = useLiteMedia();

  // background loop loads only when the section approaches
  useEffect(() => {
    const v = bg.current;
    const el = ref.current;
    if (!v || !el || isLiteMedia()) return;
    // Background loop skips the film's burned-in title cards (the Play button still opens the full film).
    const stopLoop = loopSegment(v);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!v.src) v.src = video.campus;
          if (!prefersReducedMotion()) v.play().catch(() => {});
        } else v.pause();
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      stopLoop();
    };
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        ".a-film__frame",
        { clipPath: "inset(14% 12% 14% 12% round 28px)" },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: ref.current, start: "top 90%", end: "top 10%", scrub: true } },
      );
      gsap.fromTo(".a-film__frame video", { scale: 1.2 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } });
      gsap.from(".a-film__copy > *", { autoAlpha: 0, y: 30, stagger: 0.1, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ref.current, start: "top 40%" } });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="campus" className="a-film" data-a-theme="dark">
      <div className="a-film__frame">
        <video ref={bg} muted loop playsInline preload="none" poster={poster.src} aria-hidden />
        {lite && <FilmStills keys={["film-football", "film-lab-teacher", "film-guitar", "film-cricket"]} />}
        <GridLines cols={6} />
        <div className="a-film__shade" />
        <span className="a-film__sweep" aria-hidden />
      </div>
      <div className="a-film__copy">
        <p className="a-label a-label--light">
          <span className="a-label__n">04</span>
          <span className="a-label__rule" aria-hidden />
          <span>The campus film</span>
        </p>
        <h2 className="a-film__h">
          A morning at <em>Greenwood Hills</em>
        </h2>
        <button type="button" className="a-playpill" onClick={() => setOpen(true)}>
          <span className="a-playpill__i">
            <Icon name="play" size={14} />
          </span>
          Play the film
          <span className="a-mono a-playpill__d">Full film</span>
        </button>
      </div>
      <Modal open={open} onClose={close} label="Campus film" className="a-player">
        <Player />
      </Modal>
    </section>
  );
}

function Player() {
  const v = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [t, setT] = useState(0);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    el.play().catch(() => {
      el.muted = true;
      setMuted(true);
      el.play().catch(() => {});
    });
  }, []);
  const toggle = () => {
    const el = v.current;
    if (!el) return;
    if (el.paused) el.play();
    else el.pause();
  };
  return (
    <div className="a-player__in">
      <video
        ref={v}
        src={video.campus}
        playsInline
        muted={muted}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
        onClick={toggle}
      />
      <div className="a-player__bar">
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="a-player__btn">
          <Icon name={playing ? "pause" : "play"} size={16} />
        </button>
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round(t * 1000)}
          aria-label="Seek"
          className="a-player__seek"
          style={{ ["--p" as string]: `${t * 100}%` }}
          onChange={(e) => {
            const el = v.current;
            if (el && el.duration) el.currentTime = (Number(e.target.value) / 1000) * el.duration;
          }}
        />
        <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="a-player__btn">
          <Icon name={muted ? "mute" : "sound"} size={18} />
        </button>
      </div>
    </div>
  );
}
