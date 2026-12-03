"use client";

import { useState } from "react";
import clsx from "clsx";
import { DAYS, clock } from "./dates";
import type { Lesson } from "@/content/student-demo";
import { DAY_END, DAY_START, DEMO_MINS, schoolDay, slotName, useNow, type Slot } from "./clock";
import { subjectStyle } from "./subjects";
import { Rolling } from "./ui";

/* Geometry: the school day (first bell to last, 8:40–2:10 in the demo) runs clockwise over a 280° sweep with the gap at the bottom. */
const C = 220;
const R = 150;
const SWEEP = 280;
const A0 = -SWEEP / 2;
const ang = (mins: number) => A0 + (SWEEP * (mins - DAY_START)) / (DAY_END - DAY_START);
const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: +(C + r * Math.sin(a)).toFixed(2), y: +(C - r * Math.cos(a)).toFixed(2) };
};
function arc(r: number, a: number, b: number) {
  const s = pt(r, a), e = pt(r, b);
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${e.x} ${e.y}`;
}
const GAP = 0.9;
/** Whole hours inside the school day, and the quarter hour the minor ticks start from. */
const HOURS = Array.from({ length: 24 }, (_, h) => h).filter((h) => h * 60 > DAY_START && h * 60 < DAY_END);
const Q0 = Math.floor(DAY_START / 15) * 15;
const hhmm = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

const range = (x: Slot) => `${clock(x.bell.start)}–${clock(x.bell.end)}`;

/**
 * The hero "day dial": every bell of today as an arc in its subject colour, a needle at now, and the
 * current period with a live countdown in the centre. Hover a segment to preview that period.
 * Outside school hours it runs on a labelled demo clock. The full timetable is in the list below.
 */
export default function DayDial({ serverNow, table }: { serverNow: number; table?: Record<number, (Lesson & { cls?: string })[]> }) {
  const now = useNow(serverNow);
  const day = schoolDay(now, table);
  const [peek, setPeek] = useState<number | null>(null);
  const { cur, next, mins, live, slots } = day;

  const shown = peek !== null ? slots[peek] : cur;
  const left = cur ? cur.e - mins : 0;
  const prog = cur ? (mins - cur.s) / (cur.e - cur.s) : 0;
  const nowA = ang(Math.min(Math.max(mins, DAY_START), DAY_END));
  const status = live ? `Live · ${DAYS[day.dow]}` : `Demo clock ${clock(hhmm(DEMO_MINS))} · school is closed now`;

  return (
    <div className="sx-dial">
      <p className={clsx("sx-dial__status", live && "is-live")}>
        <span className="sx-pulse" aria-hidden />
        {status}
      </p>

      <div className="sx-dial__stage">
        <svg className="sx-dial__svg" viewBox="0 0 440 440" aria-hidden onPointerLeave={() => setPeek(null)}>
          {/* hour ticks */}
          {HOURS.map((h) => {
            const a = ang(h * 60);
            const p1 = pt(R + 30, a), p2 = pt(R + 38, a), lp = pt(R + 54, a);
            return (
              <g key={h} className="sx-dial__hour">
                <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />
                <text x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="central">
                  {h > 12 ? h - 12 : h}
                </text>
              </g>
            );
          })}
          {Array.from({ length: 26 }, (_, i) => {
            const m = Q0 + 15 + i * 15;
            if (m % 60 === 0 || m >= DAY_END) return null;
            const a = ang(m);
            const p1 = pt(R + 31, a), p2 = pt(R + 34, a);
            return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className="sx-dial__minor" />;
          })}

          {/* elapsed track */}
          <path d={arc(R - 40, A0, A0 + SWEEP)} className="sx-dial__track" />
          <path d={arc(R - 40, A0, Math.max(A0 + 0.1, nowA))} className="sx-dial__elapsed sx-draw" pathLength={1} data-len="1" />

          {/* bells */}
          {slots.map((x, i) => {
            const a = ang(x.s) + GAP, b = ang(x.e) - GAP;
            const isCur = x === cur;
            const past = x.e <= mins;
            const n = x.bell.kind === "period" ? x.bell.label.replace("Period ", "") : "";
            const mid = pt(R, (a + b) / 2);
            return (
              <g
                key={x.bell.id}
                className={clsx("sx-seg", `is-${x.bell.kind}`, isCur && "is-now", past && "is-past", peek === i && "is-peek")}
                style={{ ...subjectStyle(x.lesson?.subject ?? ""), "--i": i } as React.CSSProperties}
                onPointerEnter={() => setPeek(i)}
              >
                {isCur && <path d={arc(R, a, b)} className="sx-seg__glow" />}
                <path d={arc(R, a, b)} className="sx-seg__arc" pathLength={100} />
                <path d={arc(R, a, b)} className="sx-seg__hit" />
                {n && (
                  <text x={mid.x} y={mid.y} textAnchor="middle" dominantBaseline="central" className="sx-seg__n">
                    {n}
                  </text>
                )}
              </g>
            );
          })}

          {/* needle */}
          <g className="sx-needle" transform={`rotate(${nowA.toFixed(2)} ${C} ${C})`}>
            <g className="sx-needle__in" data-a={nowA.toFixed(2)}>
              <line x1={C} y1={C - (R - 52)} x2={C} y2={C - (R + 24)} />
              <circle cx={C} cy={C - (R + 26)} r="5" />
            </g>
          </g>

          {/* ends of the day */}
          {[
            { a: A0, t: clock(hhmm(DAY_START)) },
            { a: A0 + SWEEP, t: clock(hhmm(DAY_END)) },
          ].map(({ a, t }) => {
            const p = pt(R + 2, a + (a < 0 ? -9 : 9));
            return (
              <text key={t} x={p.x} y={p.y + 26} textAnchor="middle" className="sx-dial__end">
                {t}
              </text>
            );
          })}
        </svg>

        <div className="sx-dial__core" aria-live="polite">
          {shown ? (
            <>
              <p className="sx-dial__k">
                {peek !== null && shown !== cur ? (shown.e <= mins ? "Earlier · " : "Later · ") : "Now · "}
                {shown.bell.kind === "period" ? shown.bell.label : shown.bell.label === "Assembly" ? "Assembly" : "Break"}
              </p>
              <p className="sx-dial__subj" style={subjectStyle(shown.lesson?.subject ?? "")}>
                {slotName(shown)}
              </p>
              <p className="sx-dial__room">
                {range(shown)}
                {shown.lesson ? ` · ${shown.lesson.cls ? `${shown.lesson.cls}, ` : ""}${shown.lesson.room}` : ""}
              </p>
              {shown === cur && (
                <div className="sx-dial__left">
                  <span className="sx-dial__bar" style={{ "--p": prog.toFixed(3) } as React.CSSProperties} aria-hidden>
                    <span />
                  </span>
                  <span className="sx-dial__min">
                    <strong>
                      <Rolling value={left} />
                      <span className="sp-sr">{left}</span>
                    </strong>{" "}
                    min left
                  </span>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="sx-dial__k">Between bells</p>
              <p className="sx-dial__subj">—</p>
            </>
          )}
        </div>
      </div>

      <p className="sx-dial__next">
        {next ? (
          <>
            <span className="sx-dial__nextk">Next</span>
            <span className="sx-dot" style={subjectStyle(next.lesson?.subject ?? "")} aria-hidden />
            <strong>{slotName(next)}</strong> at {clock(next.bell.start)}
            {next.lesson ? ` · ${next.lesson.cls ? `${next.lesson.cls}, ` : ""}${next.lesson.room}` : ""}
          </>
        ) : (
          <>That&rsquo;s the last bell today.</>
        )}
      </p>

      <details className="sx-dial__all">
        <summary>
          Full timetable <span className="sp-sr">for {DAYS[day.dow]}</span>
        </summary>
        <ol className="sx-tt">
          {slots.map((x) => (
            <li
              key={x.bell.id}
              className={clsx("sx-tt__row", `is-${x.bell.kind}`, x === cur && "is-now", x.e <= mins && "is-past")}
              aria-current={x === cur ? "time" : undefined}
              style={subjectStyle(x.lesson?.subject ?? "")}
            >
              <span className="sx-tt__time">{range(x)}</span>
              <span className="sx-tt__subj">{slotName(x)}</span>
              <span className="sx-tt__room">{x.lesson ? `${x.bell.label} · ${x.lesson.cls ? `${x.lesson.cls}, ` : ""}${x.lesson.room}` : ""}</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
