"use client";

import { useEffect, useState } from "react";

function parts(target: number, now: number) {
  const s = Math.max(0, Math.floor((target - now) / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/** Reunion countdown. The server renders days/hours from its own clock; seconds start ticking after mount. */
export default function Countdown({ to, serverNow }: { to: string; serverNow: number }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState(serverNow);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
      setLive(true);
    };
    const first = window.setTimeout(tick, 0);
    const t = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, []);
  const p = parts(target, now);
  const cells: [string, number][] = [
    ["days", p.d],
    ["hours", p.h],
    ["min", p.m],
    ["sec", p.s],
  ];
  return (
    <div className="al-count" role="timer" aria-label={`${p.d} days and ${p.h} hours to go`}>
      {cells.map(([k, v]) => (
        <div key={k} className="al-count__cell" aria-hidden>
          <span className="al-count__v">{k === "sec" && !live ? "––" : String(v).padStart(2, "0")}</span>
          <span className="al-count__k">{k}</span>
        </div>
      ))}
    </div>
  );
}
