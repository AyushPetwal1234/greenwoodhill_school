"use client";

import { useState } from "react";
import Link from "next/link";
import { api, Empty, Field, Modal, Pill, Search, useAction, fmtStamp } from "./ui";
import type { LiveRow, LiveSection } from "@/lib/cms/disclosure";

type DocOpt = { id: string; title: string; ext: string; category: string; visible: boolean };

export default function DisclosureAdmin({ sections, docs, meter }: { sections: LiveSection[]; docs: DocOpt[]; meter: { total: number; done: number; pct: number; missing: string[] } }) {
  const { run, busy } = useAction();
  const [q, setQ] = useState("");
  const [row, setRow] = useState<LiveRow | null>(null);
  const [showMissing, setShowMissing] = useState(false);
  const all = sections.flatMap((s) => s.rows);
  const missing = all.filter((r) => meter.missing.includes(r.id));
  const needle = q.trim().toLowerCase();

  return (
    <>
      <section className="adm-card adm-card--pad" style={{ marginBottom: 18 }} aria-labelledby="mtr">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "baseline" }}>
          <h2 className="adm-h2" id="mtr">{meter.pct}% complete</h2>
          <span style={{ color: "var(--mut)" }}>{meter.done} of {meter.total} rows have a value, a document where needed, and are confirmed</span>
        </div>
        <div className="adm-meter" style={{ marginTop: 12 }} role="progressbar" aria-valuenow={meter.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Disclosure completeness"><i style={{ width: `${meter.pct}%` }} /></div>
        {missing.length > 0 && (
          <>
            <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" style={{ marginTop: 14 }} aria-expanded={showMissing} onClick={() => setShowMissing((s) => !s)}>
              {showMissing ? "Hide" : "Show"} {missing.length} rows still missing something
            </button>
            {showMissing && (
              <div className="adm-missing">
                {missing.map((r) => (
                  <button key={r.id} type="button" onClick={() => setRow(r)}>
                    <b>{r.id.toUpperCase()}</b> {r.label.length > 54 ? `${r.label.slice(0, 54)}…` : r.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <p style={{ marginTop: 14, color: "var(--mut)", fontSize: 13.5 }}>
          <Link href="/d/disclosure" target="_blank" style={{ color: "var(--g)", fontWeight: 600 }}>See the public page ↗</Link>
        </p>
      </section>

      <div className="adm-tools"><Search value={q} onChange={setQ} label="Search rows" /></div>

      {sections.map((s) => {
        const rows = needle ? s.rows.filter((r) => `${r.label} ${r.value}`.toLowerCase().includes(needle)) : s.rows;
        if (needle && !rows.length) return null;
        const done = s.rows.filter((r) => r.complete).length;
        return (
          <details key={s.id} className="adm-card adm-sec" open={s.id === "A" || !!needle || undefined}>
            <summary><span className="adm-letter">{s.id}</span>{s.title}<small>{done}/{s.rows.length}</small></summary>
            {rows.map((r) => (
              <div key={r.id} className="adm-drow">
                <div style={{ minWidth: 0 }}>
                  <b>{r.label}</b>
                  <p>{r.value || "Nothing entered yet"}</p>
                  <div className="adm-drow__s">
                    {r.confirmed ? <Pill tone="green">Confirmed</Pill> : <Pill tone="orange">To confirm</Pill>}
                    {r.needsDoc && (r.file ? <Pill tone="green">Document attached</Pill> : r.docId ? <Pill tone="red">Document hidden</Pill> : <Pill tone="orange">Needs document</Pill>)}
                    {r.updatedAt && <span style={{ color: "var(--mut)", fontSize: 12.5 }}>Updated {fmtStamp(r.updatedAt)}</span>}
                  </div>
                </div>
                <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setRow(r)}>Edit</button>
              </div>
            ))}
          </details>
        );
      })}
      {needle && !all.some((r) => `${r.label} ${r.value}`.toLowerCase().includes(needle)) && <Empty title="No rows match" text="Try another word." />}

      <Modal open={!!row} onClose={() => setRow(null)} title={row ? `${row.id.toUpperCase()} · Edit row` : ""}>
        {row && (
          <form key={row.id} onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(() => api("PUT", `/api/admin/disclosure/${row.id}`, { value: f.get("value"), docId: f.get("docId"), confirmed: f.get("confirmed") === "on" }), "Row saved").then((ok) => ok && setRow(null));
          }}>
            <div className="adm-modal__body">
              <p style={{ fontWeight: 650 }}>{row.label}</p>
              <Field label="Value" hint={row.seedValue ? `Original: ${row.seedValue.slice(0, 120)}` : "Leave empty if the row is only a document."}>
                <textarea name="value" defaultValue={row.value} maxLength={600} rows={3} />
              </Field>
              <Field label="Attached document" hint={`Upload files first in Documents.${row.needsDoc ? " This row expects a document." : ""}`}>
                <select name="docId" defaultValue={row.docId}>
                  <option value="">No document</option>
                  {docs.map((d) => <option key={d.id} value={d.id}>{d.title} ({d.ext.toUpperCase()}{d.visible ? "" : ", hidden"})</option>)}
                </select>
              </Field>
              <label className="adm-check"><input type="checkbox" name="confirmed" defaultChecked={row.confirmed} /> Confirmed by the school. Removes the “to confirm” mark on the site.</label>
            </div>
            <footer className="adm-modal__foot">
              {row.edited && <button type="button" className="adm-btn adm-btn--ghost" style={{ marginRight: "auto" }} disabled={busy} onClick={() => run(() => api("DELETE", `/api/admin/disclosure/${row.id}`), "Row reset to the original").then((ok) => ok && setRow(null))}>Reset to original</button>}
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setRow(null)}>Cancel</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>Save row</button>
            </footer>
          </form>
        )}
      </Modal>
    </>
  );
}
