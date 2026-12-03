"use client";

import clsx from "clsx";
import { bus, busStops } from "@/content/student-demo";
import { clock, ist, toMins } from "./dates";
import { useNow } from "./clock";

const AM = busStops.map((s) => toMins(s.am));
const PM = busStops.map((s) => toMins(s.pm));
const YOU = busStops.findIndex((s) => s.you);
/** Shown when no run is on the road, so the moving bus is still visible in the demo. */
const DEMO_AM = 7 * 60 + 56;

/** Where along the stop list (0 … stops-1, fractional) the bus is at `m` minutes, for a run with `times`. */
function along(times: number[], m: number) {
  for (let i = 0; i < times.length - 1; i++) {
    const a = times[i], b = times[i + 1];
    const lo = Math.min(a, b), hi = Math.max(a, b);
    if (m >= lo && m <= hi) return i + (m - a) / (b - a);
  }
  return null;
}

const ampm = (mins: number) => {
  const h = Math.floor(mins / 60), m = mins % 60;
  return `${clock(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`)} ${h < 12 ? "am" : "pm"}`;
};

/**
 * Route 6 as a strip of stops with the bus placed by the time of day. A real build would read the
 * transport GPS; here the position comes from the demo timings and is labelled as such.
 */
export default function BusStrip({ serverNow }: { serverNow: number }) {
  const t = ist(useNow(serverNow));
  const schoolDay = t.dow >= 1 && t.dow <= 6;
  let run: "am" | "pm" = "am";
  let pos = along(AM, t.mins);
  let demo = false;
  if (schoolDay && pos !== null) run = "am";
  else if (schoolDay && along(PM, t.mins) !== null) {
    run = "pm";
    pos = along(PM, t.mins);
  } else {
    demo = true;
    pos = along(AM, DEMO_AM);
  }
  const m = demo ? DEMO_AM : t.mins;
  const p = (pos ?? 0) / (busStops.length - 1);

  let eta: React.ReactNode;
  if (run === "am") {
    eta = m < AM[YOU] ? (
      <>
        At your stop in <strong>{AM[YOU] - m} min</strong>, {ampm(AM[YOU])}
      </>
    ) : (
      <>Picked up at {ampm(AM[YOU])}. At school {ampm(AM[AM.length - 1])}.</>
    );
  } else {
    eta = m < PM[YOU] ? (
      <>
        Drop at your stop in <strong>{PM[YOU] - m} min</strong>, {ampm(PM[YOU])}
      </>
    ) : (
      <>Dropped at {ampm(PM[YOU])}.</>
    );
  }

  return (
    <div className="sx-bus">
      <p className="sx-bus__run">
        <span className={clsx("sx-pulse", !demo && "is-live")} aria-hidden />
        {demo ? `Demo · the ${ampm(DEMO_AM)} morning run` : run === "am" ? "Morning run, to school" : "Afternoon run, home"}
      </p>
      <p className="sx-bus__eta" aria-live="polite">
        {eta}
      </p>
      <div className={clsx("sx-bus__strip", run === "pm" && "is-back")} style={{ "--p": p.toFixed(4) } as React.CSSProperties}>
        <span className="sx-bus__line" aria-hidden>
          <span className="sx-bus__done" />
        </span>
        <ol className="sx-bus__stops">
          {busStops.map((s, i) => (
            <li key={s.name} className={clsx("sx-bus__stop", s.you && "is-you", s.school && "is-school")} style={{ "--s": i / (busStops.length - 1) } as React.CSSProperties}>
              <span className="sx-bus__pin" aria-hidden />
              <span className="sx-bus__name">
                {s.name}
                {s.you && <span className="sx-bus__you">Your stop</span>}
              </span>
              <span className="sx-bus__t">{ampm(run === "am" ? AM[i] : PM[i])}</span>
            </li>
          ))}
        </ol>
        <span className="sx-bus__rail" aria-hidden>
          <span className="sx-bus__bus">
          <svg viewBox="0 0 32 32" width="28" height="28">
            <rect x="5" y="5" width="22" height="19" rx="5" fill="currentColor" />
            <rect x="8" y="8" width="16" height="7" rx="2" fill="var(--sx-bus-glass, #fff)" opacity="0.9" />
            <circle cx="10.5" cy="25.5" r="2.6" fill="currentColor" />
            <circle cx="21.5" cy="25.5" r="2.6" fill="currentColor" />
            <rect x="9" y="18" width="3" height="2" rx="1" fill="var(--sx-bus-glass, #fff)" />
            <rect x="20" y="18" width="3" height="2" rx="1" fill="var(--sx-bus-glass, #fff)" />
          </svg>
          </span>
        </span>
      </div>
      <p className="sx-bus__meta">
        {bus.route} · {bus.name} · {bus.monthly} a month
      </p>
    </div>
  );
}
