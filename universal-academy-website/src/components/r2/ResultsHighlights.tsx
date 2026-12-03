"use client";

import { useId, useRef, useState } from "react";
import { resultRows } from "@/content/r2/results";
import { resultsHighlights as r } from "@/content/r2/results";
import type { Status } from "@/content/school";
import Tag from "./Tag";
import { Star } from "./icons";
import { radioKeys, useCountUp, useInView } from "./hooks";
import "./r2.css";

const years = [...new Set(resultRows.map((x) => x.year))].sort().reverse();
/** No results published yet: one session button and placeholder figures in the same tiles. */
const sessions = years.length ? years : [r.session];

function Pending({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="r2-rh-fig">
      <p className="r2-rh-num" aria-label={`${label}: to come from the school`}><span aria-hidden>—</span></p>
      <p className="r2-rh-lab">{label}</p>
      <p className="r2-muted r2-rh-sub">{sub}</p>
      <Tag status="placeholder" />
    </div>
  );
}

function Big({ value, decimals = 0, suffix = "", seen, label, sub, status, ring }: { value: number; decimals?: number; suffix?: string; seen: boolean; label: string; sub?: string; status?: Status; ring?: number }) {
  const n = useCountUp(value, seen, { decimals, duration: 1500 });
  return (
    <div className="r2-rh-fig">
      <p className="r2-rh-num" aria-label={`${label}: ${value.toLocaleString("en-IN", { maximumFractionDigits: decimals })}${suffix}`}>
        <span aria-hidden>{n.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</span>
      </p>
      <p className="r2-rh-lab">{label}</p>
      {sub && <p className="r2-muted r2-rh-sub">{sub}</p>}
      {ring !== undefined && <span className="r2-rh-bar" aria-hidden><i style={{ transform: `scaleX(${seen ? ring / 100 : 0})` }} /></span>}
      {status && status !== "real" && <Tag status={status} />}
    </div>
  );
}

export default function ResultsHighlights() {
  const uid = useId();
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const [session, setSession] = useState(sessions[0] ?? r.session);
  const x = resultRows.find((a) => a.cls === "X" && a.year === session);
  const xii = resultRows.find((a) => a.cls === "XII" && a.year === session);
  const students = (x?.registered ?? 0) + (xii?.registered ?? 0);
  return (
    <section className="r2 r2-mod r2-rh" data-r2="ResultsHighlights" aria-labelledby={`${uid}-t`}>
      <div className="r2-rh-in" ref={ref}>
        <header className="r2-head">
          <p className="r2-eyebrow">Board results</p>
          <h3 className="r2-h3" id={`${uid}-t`}>Results at a glance</h3>
        </header>

        <div className="r2-seg" role="radiogroup" aria-label="Session">
          {sessions.map((s) => <button key={s} type="button" role="radio" aria-checked={s === session} tabIndex={s === session ? 0 : -1} onKeyDown={radioKeys} onClick={() => setSession(s)}>{s}</button>)}
        </div>

        <div className="r2-rh-figs" aria-live="polite">
          {!years.length && r.pending.map((p) => <Pending key={p.label} label={p.label} sub={p.sub} />)}
          {x && <Big key={`x${session}`} value={x.pct} decimals={x.pct % 1 ? 2 : 0} suffix="%" seen={seen} label="ICSE (Class X) pass rate" sub={`${x.passed} of ${x.registered} passed`} status={x.status} ring={x.pct} />}
          {xii && <Big key={`xii${session}`} value={xii.pct} decimals={xii.pct % 1 ? 2 : 0} suffix="%" seen={seen} label="ISC (Class XII) pass rate" sub={`${xii.passed} of ${xii.registered} passed`} status={xii.status} ring={xii.pct} />}
          {years.length > 0 && <Big key={`s${session}`} value={students} seen={seen} label="Students in the boards" sub={`Class X and XII, ${session}`} />}
        </div>

        <p className="r2-rh-three"><Star size={18} /> {r.classXThreeYears.text} {r.classXThreeYears.status !== "real" && <Tag status={r.classXThreeYears.status} />}</p>

        <div className="r2-rh-top">
          <h4 className="r2-h4">Our toppers</h4>
          <ul className="r2-rh-slots">
            {["ISC (Class XII) topper", "ICSE (Class X) topper", "Subject toppers"].map((t) => (
              <li key={t}>
                <span className="r2-rh-slot" aria-hidden data-img-slot="r2-topper-portrait"><Star size={22} /></span>
                <b>{t}</b>
                <span className="r2-muted">To be announced by the school</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="r2-fine r2-muted">Source: {r.source}.</p>
      </div>
    </section>
  );
}
