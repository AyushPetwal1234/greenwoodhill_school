"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { img } from "@/content/media";
import { thisWeek as staticWeek } from "@/content/school";
import { useCms } from "@/components/cms/CmsProvider";
import ToConfirm from "@/components/r2/ToConfirm";
import { IChevL, IChevR } from "./icons";

const MS = 3200;

/** "Stories" for the week: tap the right side for the next day, the left for the last, or let it play. */
export default function ThisWeek() {
  const live = useCms()?.week;
  const thisWeek: { week: number; range: string; note: string; days: { day: string; date: string; title: string; who: string; image: string; src?: string; alt?: string }[] } = live ?? staticWeek;
  const photo = (x: { image: string; src?: string; alt?: string }) => (x.src ? { src: x.src, alt: x.alt ?? "" } : img(x.image));
  const days = thisWeek.days;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
  const box = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);

  const go = useCallback((n: number) => setI((n + days.length) % days.length), [days.length]);
  const d = days[i] ?? days[0];
  return (
    <div
      ref={box}
      className="wk"
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <ol className="wk__bars" aria-hidden>
        {days.map((x, n) => (
          <li key={x.day} className={n < i ? "is-done" : n === i ? "is-now" : ""}>
            <i
              key={n === i ? `now-${i}` : n}
              style={n === i ? { animationDuration: `${MS}ms`, animationPlayState: paused || !seen ? "paused" : "running", animationName: reduced ? "none" : undefined, width: reduced && n === i ? "100%" : undefined } : undefined}
              onAnimationEnd={n === i ? () => go(i + 1) : undefined}
            />
          </li>
        ))}
      </ol>
      <div
        className="wk__frame"
        aria-live="polite"
        onTouchStart={(e) => {
          touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          setPaused(true);
        }}
        onTouchEnd={(e) => {
          const t = touch.current;
          touch.current = null;
          setPaused(false);
          if (!t) return;
          const dx = e.changedTouches[0].clientX - t.x;
          const dy = e.changedTouches[0].clientY - t.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(i + (dx < 0 ? 1 : -1));
        }}
      >
        {days.map((x, n) => (
          <Image key={x.day} src={photo(x).src} alt={n === i ? photo(x).alt : ""} fill sizes="(max-width: 767px) 92vw, 40vw" className={`wk__img${n === i ? " is-on" : ""}`} loading={n < 2 ? "eager" : "lazy"} />
        ))}
        <div className="wk__shade" />
        <button type="button" className="wk__hit wk__hit--l" onClick={() => go(i - 1)} aria-label="Previous day" />
        <button type="button" className="wk__hit wk__hit--r" onClick={() => go(i + 1)} aria-label="Next day" />
        <div className="wk__txt">
          <p className="wk__day">{d.day} · {d.date}</p>
          <p className="wk__title">{d.title}</p>
          <p className="wk__who">{d.who}</p>
        </div>
        <div className="wk__nav">
          <button type="button" onClick={() => go(i - 1)} aria-label="Previous day"><IChevL size={18} /></button>
          <button type="button" onClick={() => go(i + 1)} aria-label="Next day"><IChevR size={18} /></button>
        </div>
      </div>
      <p className="wk__note">
        Week {thisWeek.week} · {thisWeek.range}. Earlier: {staticWeek.archive.slice(0, 2).map((a) => `week ${a.week} (${a.highlights[0]})`).join(", ")}. <ToConfirm status="sample" label="sample captions" />
      </p>
    </div>
  );
}
