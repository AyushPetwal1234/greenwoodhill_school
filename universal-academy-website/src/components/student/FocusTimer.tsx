"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";

const MODES = { focus: { label: "Focus", mins: 25 }, rest: { label: "Break", mins: 5 } } as const;
type Mode = keyof typeof MODES;

/** Fired by the command palette to start a focus block. */
export const FOCUS_EVENT = "sx:focus-start";

const C = 2 * Math.PI * 52;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** A 25 / 5 study timer. Lives only in this tab; nothing is saved. */
export default function FocusTimer() {
  const [mode, setMode] = useState<Mode>("focus");
  const [left, setLeft] = useState(MODES.focus.mins * 60);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const total = MODES[mode].mins * 60;

  useEffect(() => {
    if (endAt === null) return;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        const nextMode: Mode = mode === "focus" ? "rest" : "focus";
        setEndAt(null);
        setMode(nextMode);
        setLeft(MODES[nextMode].mins * 60);
        setNote(mode === "focus" ? "Focus block done. Take five." : "Break over. Ready for the next block?");
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [endAt, mode]);

  useEffect(() => {
    const start = () => {
      setMode("focus");
      setLeft(MODES.focus.mins * 60);
      setEndAt(Date.now() + MODES.focus.mins * 60_000);
      setNote("Focus block started.");
    };
    window.addEventListener(FOCUS_EVENT, start);
    return () => window.removeEventListener(FOCUS_EVENT, start);
  }, []);

  const toggle = () => {
    if (endAt !== null) {
      setEndAt(null);
      setNote("Paused.");
    } else {
      setEndAt(Date.now() + left * 1000);
      setNote(`${MODES[mode].label} started.`);
    }
  };
  const pick = (m: Mode) => {
    setEndAt(null);
    setMode(m);
    setLeft(MODES[m].mins * 60);
    setNote("");
  };

  const p = 1 - left / total;
  return (
    <div className={clsx("sx-focus", endAt !== null && "is-running", `is-${mode}`)}>
      <div className="sx-focus__modes" role="group" aria-label="Timer length">
        {(Object.keys(MODES) as Mode[]).map((m) => (
          <button key={m} type="button" className={clsx("sx-seg-btn", mode === m && "is-on")} aria-pressed={mode === m} onClick={() => pick(m)}>
            {MODES[m].label} {MODES[m].mins}
          </button>
        ))}
      </div>
      <div className="sx-focus__ring">
        <svg viewBox="0 0 120 120" aria-hidden>
          <circle cx="60" cy="60" r="52" className="sx-focus__track" />
          <circle cx="60" cy="60" r="52" className="sx-focus__arc" strokeDasharray={`${(C * p).toFixed(1)} ${C.toFixed(1)}`} transform="rotate(-90 60 60)" />
        </svg>
        <span className="sx-focus__t" role="timer" aria-label={`${MODES[mode].label}: ${mmss(left)} left`}>
          {mmss(left)}
        </span>
      </div>
      <div className="sx-focus__btns">
        <button type="button" className="sx-btn sx-btn--solid" onClick={toggle}>
          {endAt !== null ? "Pause" : left < total ? "Resume" : "Start"}
        </button>
        <button type="button" className="sx-btn" onClick={() => pick(mode)} disabled={left === total && endAt === null}>
          Reset
        </button>
      </div>
      <p className="sx-focus__note" aria-live="polite">
        {note || "Phone face down. One task."}
      </p>
    </div>
  );
}
