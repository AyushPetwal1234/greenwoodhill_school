"use client";

import { useState } from "react";
import { api, Confirm, Pill, useAction } from "./ui";
import type { SettingRow } from "@/lib/cms/settings";

function Row({ r }: { r: SettingRow }) {
  const { run, busy } = useAction();
  const [value, setValue] = useState(r.value);
  const [confirmed, setConfirmed] = useState(r.confirmed);
  const dirty = value !== r.value || confirmed !== r.confirmed;
  return (
    <form className="adm-set" onSubmit={(e) => { e.preventDefault(); run(() => api("PUT", `/api/admin/settings/${r.group}/${r.id}`, { value, note: r.note, confirmed }), `${r.label} saved`); }}>
      <div style={{ minWidth: 0 }}>
        <b style={{ fontWeight: 650 }}>{r.label}</b>
        <div style={{ color: "var(--mut)", fontSize: 13 }}>{r.note || r.hint || ""}</div>
        <div style={{ marginTop: 4 }}>{confirmed ? <Pill tone="green">Confirmed</Pill> : <Pill tone="orange">To confirm</Pill>}</div>
      </div>
      <input type="text" value={value} maxLength={80} onChange={(e) => setValue(e.target.value)} aria-label={`${r.label} value`} />
      <label className="adm-switch"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} /> Confirmed by school</label>
      <button type="submit" className="adm-btn adm-btn--primary adm-btn--sm" disabled={busy || !dirty}>Save</button>
    </form>
  );
}

export default function SettingsAdmin({ rows }: { rows: SettingRow[] }) {
  const { run, busy } = useAction();
  const [ask, setAsk] = useState(false);
  return (
    <>
      <h2 className="adm-h2" style={{ margin: "0 0 10px" }}>Contact and timings</h2>
      <div className="adm-card" style={{ marginBottom: 24 }}>{rows.filter((r) => r.group === "contact").map((r) => <Row key={r.id} r={r} />)}</div>
      <h2 className="adm-h2" style={{ margin: "0 0 10px" }}>School facts (header strip and facts rows)</h2>
      <div className="adm-card" style={{ marginBottom: 24 }}>{rows.filter((r) => r.group === "credential").map((r) => <Row key={r.id} r={r} />)}</div>
      <div className="adm-card adm-card--pad adm-danger">
        <h2 className="adm-h2">Reset demo data</h2>
        <p style={{ color: "var(--mut)", margin: "6px 0 14px", maxWidth: "62ch" }}>Puts every document, notice, event, student post, disclosure edit and setting back to the starting content. Uploaded files are deleted. The activity log and enquiry notes stay.</p>
        <button type="button" className="adm-btn adm-btn--danger" disabled={busy} onClick={() => setAsk(true)}>Reset demo data…</button>
      </div>
      <Confirm open={ask} title="Reset all demo data?" text="This removes everything staff and students added and restores the starting content on the website. It cannot be undone." action="Yes, reset everything" danger onCancel={() => setAsk(false)} onConfirm={() => { setAsk(false); run(() => api("POST", "/api/admin/settings/reset", {}), "Demo data reset. The site is back to the starting content."); }} />
    </>
  );
}
