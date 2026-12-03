"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import type { GbColumn } from "@/lib/lms/grade";
import Mono from "@/components/teacher/Mono";

export type GbRowLite = { id: string; roll: number; name: string; cells: (number | null)[]; cat: { tests: number | null; assignments: number | null; quizzes: number | null }; weighted: number | null; trend: number[] };

const KIND = { test: "Test", assignment: "Assignment", quiz: "Quiz" } as const;
const band = (pct: number) => (pct >= 85 ? 4 : pct >= 70 ? 3 : pct >= 55 ? 2 : pct >= 40 ? 1 : 0);

function Spark({ v }: { v: number[] }) {
  if (v.length < 2) return null;
  const pts = v.map((p, i) => `${((i / (v.length - 1)) * 76 + 2).toFixed(1)},${(22 - (p / 100) * 20).toFixed(1)}`).join(" ");
  const last = v[v.length - 1];
  return (
    <svg className="lx-spark" viewBox="0 0 80 24" aria-hidden>
      <polyline points={pts} />
      <circle cx={78} cy={(22 - (last / 100) * 20).toFixed(1)} r="2.4" />
    </svg>
  );
}

/** Pupil × assessment grid with category and weighted averages, a sparkline per pupil, sorting and CSV export. */
export default function Gradebook({ cols, rows, weights, file }: { cols: GbColumn[]; rows: GbRowLite[]; weights: { tests: number; assignments: number; quizzes: number }; file: string }) {
  const [sort, setSort] = useState<"roll" | "name" | "avg">("roll");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const f = rows.filter((r) => r.name.toLowerCase().includes(q.toLowerCase()) || String(r.roll) === q.trim());
    return [...f].sort((a, b) => (sort === "roll" ? a.roll - b.roll : sort === "name" ? a.name.localeCompare(b.name) : (b.weighted ?? -1) - (a.weighted ?? -1)));
  }, [rows, sort, q]);
  const classAvg = rows.filter((r) => r.weighted !== null).reduce((s, r, _, a) => s + (r.weighted ?? 0) / a.length, 0);

  function exportCsv() {
    const esc = (v: string | number | null) => {
      const s = v === null ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const head = ["Roll", "Name", ...cols.map((c) => `${c.name} (/${c.max})`), "Tests %", "Assignments %", "Quizzes %", "Weighted %"];
    const lines = [head, ...rows.map((r) => [r.roll, r.name, ...r.cells, r.cat.tests?.toFixed(1) ?? "", r.cat.assignments?.toFixed(1) ?? "", r.cat.quizzes?.toFixed(1) ?? "", r.weighted?.toFixed(1) ?? ""])];
    const blob = new Blob(["﻿" + lines.map((l) => l.map(esc).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <section className="sx-tile lx-gb" aria-label="Gradebook">
      <div className="lx-gb__bar">
        <p className="lx-gb__w">
          Weighted average: tests <b>{weights.tests}%</b> · assignments <b>{weights.assignments}%</b> · quizzes <b>{weights.quizzes}%</b>. Missing work past its date counts as 0.
        </p>
        <div className="lx-gb__tools">
          <label className="tp-f lx-gb__search">
            <span className="sp-sr">Find a pupil</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a pupil" />
          </label>
          <div className="lx-filters" role="group" aria-label="Sort by">
            {(["roll", "name", "avg"] as const).map((k) => (
              <button key={k} type="button" className={clsx("sx-seg-btn", sort === k && "is-on")} aria-pressed={sort === k} onClick={() => setSort(k)}>
                {k === "avg" ? "Average" : k === "roll" ? "Roll" : "Name"}
              </button>
            ))}
          </div>
          <button type="button" className="sx-btn sx-btn--solid" onClick={exportCsv}>
            Export CSV
          </button>
        </div>
      </div>
      <div className="lx-gb__scroll" role="region" aria-label="Marks table" tabIndex={0}>
        <table className="lx-gb__t">
          <thead>
            <tr>
              <th scope="col" className="lx-gb__pupil">
                Pupil
              </th>
              {cols.map((c) => (
                <th key={c.id} scope="col" className={`is-${c.kind}`}>
                  <span className="lx-gb__k">{KIND[c.kind]}</span>
                  <span className="lx-gb__n" title={c.name}>
                    {c.name}
                  </span>
                  <span className="lx-gb__max">/{c.max}</span>
                </th>
              ))}
              <th scope="col" className="lx-gb__avg">
                Weighted
                <span className="lx-gb__max">class {classAvg.toFixed(0)}%</span>
              </th>
              <th scope="col">
                <span className="sp-sr">Trend</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <th scope="row" className="lx-gb__pupil">
                  <Mono id={r.id} name={r.name} />
                  <span>
                    {r.name}
                    <small>Roll {r.roll}</small>
                  </span>
                </th>
                {r.cells.map((v, i) => {
                  const pct = v === null ? null : (v / cols[i].max) * 100;
                  return (
                    <td key={cols[i].id} className={clsx(pct === null ? "is-na" : `b${band(pct)}`)}>
                      {v === null ? "–" : v}
                    </td>
                  );
                })}
                <td className={clsx("lx-gb__avg", r.weighted !== null && `b${band(r.weighted)}`)}>{r.weighted === null ? "–" : `${r.weighted.toFixed(1)}%`}</td>
                <td className="lx-gb__trend">
                  <Spark v={r.trend} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
