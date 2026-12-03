"use client";

import { useMemo, useState, useTransition } from "react";
import clsx from "clsx";
import { saveTestMarks } from "@/lib/lms/actions";

type Row = { id: string; roll: number; name: string; mark: number | null };

/** Enter a test's marks in a grid; the class histogram, average and below-40% flags update as you type. */
export default function MarksEntry({ test, rows }: { test: { id: string; name: string; max: number }; rows: Row[] }) {
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((r) => [r.id, r.mark === null ? "" : String(r.mark)])));
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const pass = Math.ceil(test.max * 0.4);

  const nums = useMemo(
    () =>
      rows
        .map((r) => Number(vals[r.id]))
        .filter((v, i) => vals[rows[i].id] !== "" && Number.isFinite(v)),
    [rows, vals],
  );
  const bins = Array.from({ length: 5 }, () => 0);
  nums.forEach((v) => bins[Math.min(4, Math.floor((v / test.max) * 5))]++);
  const peak = Math.max(1, ...bins);
  const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const median = sorted.length ? (sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2) : 0;
  const low = rows.filter((r) => vals[r.id] !== "" && Number(vals[r.id]) < pass);

  function set(id: string, v: string) {
    if (v !== "" && !/^\d{0,3}(\.5?)?$/.test(v)) return;
    if (v !== "" && Number(v) > test.max) return;
    setVals((s) => ({ ...s, [id]: v }));
    setDirty(true);
    setMsg("");
  }

  function save() {
    start(async () => {
      const r = await saveTestMarks(test.id, Object.fromEntries(rows.map((x) => [x.id, vals[x.id] === "" ? null : Number(vals[x.id])])));
      if (r.ok) {
        setDirty(false);
        setMsg("Marks saved. They're in the gradebook now.");
      } else setMsg(r.error);
    });
  }

  return (
    <div className="tp-marks">
      <div className="tp-marks__chart">
        <div className="tp-hist" role="img" aria-label={`Class spread: ${bins.map((b, i) => `${b} pupils between ${i * 20} and ${(i + 1) * 20} percent`).join(", ")}`}>
          {bins.map((b, i) => (
            <span key={i} className={clsx("tp-hist__bar", i < 2 && "is-low")} style={{ "--h": (b / peak).toFixed(3) } as React.CSSProperties}>
              <b>{b}</b>
              <i>{i * 20}–{(i + 1) * 20}%</i>
            </span>
          ))}
        </div>
        <dl className="tp-marks__stats">
          <div>
            <dt>Entered</dt>
            <dd>
              {nums.length}/{rows.length}
            </dd>
          </div>
          <div>
            <dt>Average</dt>
            <dd>
              {avg.toFixed(1)}
              <small>/{test.max}</small>
            </dd>
          </div>
          <div>
            <dt>Median</dt>
            <dd>{median}</dd>
          </div>
          <div className={low.length ? "is-low" : ""}>
            <dt>Below {pass}</dt>
            <dd>{low.length}</dd>
          </div>
        </dl>
      </div>

      <ul className="tp-marks__grid" aria-label={`${test.name}, marks out of ${test.max}`}>
        {rows.map((r) => {
          const v = vals[r.id];
          const isLow = v !== "" && Number(v) < pass;
          return (
            <li key={r.id} className={clsx("tp-mk", isLow && "is-low", v === "" && "is-empty")}>
              <label>
                <span className="tp-mk__roll">{r.roll}</span>
                <span className="tp-mk__name">{r.name}</span>
                <input inputMode="decimal" value={v} onChange={(e) => set(r.id, e.target.value)} aria-label={`Marks for roll ${r.roll}, ${r.name}, out of ${test.max}`} placeholder="–" />
              </label>
            </li>
          );
        })}
      </ul>
      <div className="tp-form__end">
        <button type="button" className="sx-btn sx-btn--solid" onClick={save} disabled={pending || !dirty}>
          {pending ? "Saving…" : dirty ? "Save marks" : "Saved"}
        </button>
        <p className="tp-msg" role="status">
          {msg || (low.length ? `${low.length} below ${pass}/${test.max}: worth a word before PT-III.` : "")}
        </p>
      </div>
    </div>
  );
}
