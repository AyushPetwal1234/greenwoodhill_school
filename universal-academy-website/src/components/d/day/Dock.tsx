"use client";

import Link from "next/link";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import type { DayClock } from "./clock";
import { MOMENTS, T0, T1, fmt, momentAt, statusFor } from "./timeline";

const SPAN = T1 - T0;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function useMinute(clock: DayClock) {
  const [m, setM] = useState(() => Math.round(clock.min));
  useEffect(() => {
    const on = () => setM((p) => {
      const n = Math.round(clock.min);
      return n === p ? p : n;
    });
    on();
    return clock.subscribe(on);
  }, [clock]);
  return m;
}

/**
 * The time scrubber: a real slider (pointer, touch, arrow keys), play / pause, a "Now" chip,
 * and one status line with a link that changes with the time.
 */
export default function Dock({ clock, night, canNow, onStart, onNow, onTake, reduced, still }: { clock: DayClock; night: boolean; canNow: boolean; onStart: () => void; onNow: () => void; onTake: () => void; reduced: boolean; still: boolean }) {
  const min = useMinute(clock);
  const rail = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);
  const userPaused = useRef(false);
  const resume = useRef(0);
  const down = useRef(false);

  useEffect(() => {
    const paint = () => {
      const el = slider.current;
      if (!el) return;
      el.style.setProperty("--p", ((clock.min - T0) / SPAN).toFixed(4));
      el.setAttribute("aria-valuenow", String(Math.round(clock.min)));
      el.setAttribute("aria-valuetext", `${fmt(clock.min)}, ${labelFor(clock.min)}`);
      setPlaying((p) => (p === clock.playing ? p : clock.playing));
      setDone((p) => (p === clock.finished ? p : clock.finished));
    };
    paint();
    const off = clock.subscribe(paint);
    const poll = window.setInterval(() => setPlaying((p) => (p === clock.playing ? p : clock.playing)), 400);
    return () => {
      off();
      window.clearInterval(poll);
      window.clearTimeout(resume.current);
    };
  }, [clock]);

  const take = () => {
    onTake();
    clock.pause();
    setPlaying(false);
    window.clearTimeout(resume.current);
    if (!userPaused.current && !reduced && !still) resume.current = window.setTimeout(() => !down.current && clock.play(), 6000);
  };
  const at = (x: number) => {
    const r = rail.current!.getBoundingClientRect();
    return T0 + clamp((x - r.left) / r.width, 0, 1) * SPAN;
  };
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    down.current = true;
    clock.setDragging(true);
    take();
    e.currentTarget.setPointerCapture(e.pointerId);
    clock.set(at(e.clientX));
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (down.current) clock.set(at(e.clientX));
  };
  const end = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!down.current) return;
    down.current = false;
    clock.setDragging(false);
    if (e.pointerType === "touch") {
      const near = MOMENTS.reduce((a, b) => (Math.abs(b.mark - clock.min) < Math.abs(a.mark - clock.min) ? b : a));
      if (Math.abs(near.mark - clock.min) < 16) clock.set(near.mark);
    }
    take();
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 30 : 5;
    let m = clock.min;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") m += step;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") m -= step;
    else if (e.key === "PageUp") m += 60;
    else if (e.key === "PageDown") m -= 60;
    else if (e.key === "Home") m = T0;
    else if (e.key === "End") m = T1;
    else return;
    e.preventDefault();
    take();
    clock.set(m);
  };
  const jump = (m: number) => {
    take();
    clock.set(m);
  };

  const st = night ? { text: "Quiet night on campus", link: undefined } : statusFor(min);
  const here = momentAt(min);
  return (
    <div className="dy-dock">
      <div className="dy-status">
        <p className="dy-status__line" aria-live="polite">
          <span className="dy-time" aria-hidden>{fmt(min)}</span>
          <span className="dy-status__txt">{st.text}</span>
          {st.link && (
            <Link href={st.link.href} className="dy-status__link">
              {st.link.label} <span aria-hidden>→</span>
            </Link>
          )}
        </p>
        <p className="dy-note"><i aria-hidden /> Illustrative school day</p>
      </div>
      <div className="dy-ctl">
        {night ? (
          <button type="button" className="dy-start" onClick={onStart}>
            See a school day <span aria-hidden>▶</span>
          </button>
        ) : (
          <button
            type="button"
            className="dy-play"
            aria-label={playing ? "Pause the day" : done ? "Replay the day" : "Play the day"}
            aria-pressed={playing}
            disabled={reduced || still}
            onClick={() => {
              userPaused.current = playing;
              window.clearTimeout(resume.current);
              clock.toggle();
              setPlaying(clock.playing);
            }}
          >
            {done && !playing ? (
              <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden><path d="M8 2.5a5.5 5.5 0 1 0 5.2 3.7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M8 0.2v5l3.6-2.5z" fill="currentColor" /></svg>
            ) : playing ? (
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><rect x="2" y="1.5" width="3.6" height="11" rx="1" fill="currentColor" /><rect x="8.4" y="1.5" width="3.6" height="11" rx="1" fill="currentColor" /></svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M3 1.8v10.4a.8.8 0 0 0 1.2.7l8.2-5.2a.8.8 0 0 0 0-1.4L4.200 1.100A.8.8 0 0 0 3 1.800Z" fill="currentColor" /></svg>
            )}
          </button>
        )}
        <div className="dy-trackwrap">
          <div
            ref={slider}
            className="dy-track"
            role="slider"
            tabIndex={0}
            aria-label="Time of day, 6:30 am to 6:30 pm"
            aria-valuemin={T0}
            aria-valuemax={T1}
            aria-valuenow={T0}
            aria-valuetext="6:30 am"
            aria-orientation="horizontal"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={end}
            onPointerCancel={end}
            onKeyDown={onKey}
          >
            <div ref={rail} className="dy-rail">
              <i className="dy-fill" />
              {MOMENTS.map((m) => (
                <b key={m.id} className={clsx("dy-tick", here === m.id && "is-on")} style={{ left: `${((m.mark - T0) / SPAN) * 100}%` }} />
              ))}
              <span className="dy-thumb" />
            </div>
          </div>
          <div className="dy-marks">
            {MOMENTS.map((m) => (
              <button key={m.id} type="button" tabIndex={-1} className={clsx("dy-mark", here === m.id && "is-on")} style={{ left: `${((m.mark - T0) / SPAN) * 100}%` }} aria-label={`Jump to ${m.label}, ${fmt(m.mark)}`} onClick={() => jump(m.mark)}>
                <span className="dy-mark__i" aria-hidden>{m.icon}</span>
                <span className="dy-mark__t">{m.label}</span>
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="dy-now" onClick={onNow} disabled={!canNow && !night} aria-label="Jump to the real time in Dehradun">
          Now
        </button>
      </div>
    </div>
  );
}

function labelFor(m: number) {
  const id = momentAt(m);
  return id === "dawn" ? "Dawn" : MOMENTS.find((x) => x.id === id)?.label ?? "";
}
