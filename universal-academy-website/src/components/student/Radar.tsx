"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import clsx from "clsx";
import { marks, terms } from "@/content/student-demo";
import { subjectShort, subjectStyle } from "./subjects";

const C = 180;
const R = 118;
const MIN = 40;
const MAX = 100;
const N = marks.length;

const r = (v: number) => (R * (v - MIN)) / (MAX - MIN);
const at = (i: number, rad: number) => {
  const a = (i / N) * Math.PI * 2 - Math.PI / 2;
  return [+(C + rad * Math.cos(a)).toFixed(2), +(C + rad * Math.sin(a)).toFixed(2)] as const;
};
const shape = (vals: number[]) => vals.map((v, i) => at(i, r(v)).join(",")).join(" ");
const scores = (t: number) => marks.map((m) => m.scores[t]);
const avg = (t: number) => Math.round(scores(t).reduce((a, b) => a + b, 0) / N);

/**
 * Results as a radar of the six subjects. The term buttons morph the polygon (a gsap tween; instant with
 * reduced motion), with the previous term as a dashed ghost. The full marks table is always in the
 * DOM for screen readers; the SVG is decorative.
 */
export default function Radar() {
  const [term, setTerm] = useState(terms.length - 1);
  const [vals, setVals] = useState(() => scores(terms.length - 1));
  const from = useRef(vals);

  useEffect(() => {
    const target = scores(term);
    const o = { k: 0 };
    const start = from.current;
    if (prefersReducedMotion()) {
      from.current = target;
      const id = requestAnimationFrame(() => setVals(target));
      return () => cancelAnimationFrame(id);
    }
    const tw = gsap.to(o, {
      k: 1,
      duration: 0.9,
      ease: "expo.out",
      onUpdate: () => {
        const v = start.map((s, i) => s + (target[i] - s) * o.k);
        from.current = v;
        setVals(v);
      },
    });
    return () => {
      tw.kill();
    };
  }, [term]);

  const cur = scores(term);
  const best = marks.reduce((b, m) => (m.scores[term] > b.scores[term] ? m : b));
  const improved = term > 0 ? marks.reduce((b, m) => (m.scores[term] - m.scores[0] > b.scores[term] - b.scores[0] ? m : b)) : null;

  return (
    <div className="sx-radar">
      <div className="sx-radar__terms" role="group" aria-label="Show term">
        {terms.map((t, i) => (
          <button key={t} type="button" className={clsx("sx-seg-btn", i === term && "is-on")} aria-pressed={i === term} onClick={() => setTerm(i)}>
            {t}
            <span className="sx-seg-btn__v">{avg(i)}%</span>
          </button>
        ))}
      </div>

      <div className="sx-radar__body">
        <svg className="sx-radar__svg" viewBox="0 0 360 360" aria-hidden>
          {[60, 80, 100].map((v) => (
            <polygon key={v} points={shape(Array(N).fill(v))} className="sx-radar__ring" />
          ))}
          {marks.map((_, i) => {
            const [x, y] = at(i, R);
            return <line key={i} x1={C} y1={C} x2={x} y2={y} className="sx-radar__spoke" />;
          })}
          {[60, 80, 100].map((v) => {
            const [x, y] = at(0, r(v));
            return (
              <text key={v} x={x + 5} y={y + 3} className="sx-radar__scale">
                {v}
              </text>
            );
          })}
          {term > 0 && <polygon points={shape(scores(term - 1))} className="sx-radar__ghost" />}
          <polygon points={shape(vals)} className="sx-radar__area" />
          {vals.map((v, i) => {
            const [x, y] = at(i, r(v));
            return <circle key={i} cx={x} cy={y} r="5.5" className="sx-radar__pt" style={subjectStyle(marks[i].subject)} />;
          })}
          {marks.map((m, i) => {
            const [x, y] = at(i, R + 26);
            return (
              <text key={m.subject} x={x} y={y} textAnchor="middle" dominantBaseline="central" className="sx-radar__lab">
                {m.short}
              </text>
            );
          })}
        </svg>

        <ul className="sx-radar__list">
          {marks.map((m, i) => {
            const d = term > 0 ? m.scores[term] - m.scores[term - 1] : 0;
            return (
              <li key={m.subject} style={subjectStyle(m.subject)}>
                <span className="sx-dot" aria-hidden />
                <span className="sx-radar__s">{subjectShort(m.subject)}</span>
                <span className="sx-radar__v">{cur[i]}</span>
                {term > 0 && (
                  <span className={clsx("sx-delta", d >= 0 ? "is-up" : "is-down")}>
                    {d >= 0 ? "▲" : "▼"}
                    {Math.abs(d)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sx-radar__calls">
        <p className="sx-call" style={subjectStyle(best.subject)}>
          <span className="sx-call__k">Best subject</span>
          <span className="sx-call__v">
            {best.subject} <b>{best.scores[term]}</b>
          </span>
        </p>
        {improved ? (
          <p className="sx-call" style={subjectStyle(improved.subject)}>
            <span className="sx-call__k">Most improved since PT-I</span>
            <span className="sx-call__v">
              {improved.subject} <b>+{improved.scores[term] - improved.scores[0]}</b>
            </span>
          </p>
        ) : (
          <p className="sx-call">
            <span className="sx-call__k">Session average</span>
            <span className="sx-call__v">
              {terms[0]} <b>{avg(0)}%</b>
            </span>
          </p>
        )}
      </div>

      <table className="sp-sr">
        <caption>Marks in percent by term</caption>
        <thead>
          <tr>
            <th scope="col">Subject</th>
            {terms.map((t) => (
              <th key={t} scope="col">
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {marks.map((m) => (
            <tr key={m.subject}>
              <th scope="row">{m.subject}</th>
              {m.scores.map((s, i) => (
                <td key={i}>{s}</td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row">Average</th>
            {terms.map((_, i) => (
              <td key={i}>{avg(i)}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
