"use client";

import { useState } from "react";
import { api, Empty, Field, Modal, Pill, Search, useAction, fmtStamp } from "./ui";
import type { EnquiryMeta } from "@/lib/cms/types";

type Row = { ref: string; kind: string; kindLabel: string; at: string; name: string; phone: string; data: [string, string][]; meta: EnquiryMeta };
const TONE = { new: "orange", contacted: "blue", closed: "grey" } as const;
const LABEL = { new: "New", contacted: "Contacted", closed: "Closed" } as const;

export default function EnquiriesAdmin({ items }: { items: Row[] }) {
  const { run, busy } = useAction();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("all");
  const [kind, setKind] = useState("all");
  const [open, setOpen] = useState<Row | null>(null);
  const kinds = [...new Set(items.map((i) => i.kind))];
  const shown = items.filter((i) => (tab === "all" || i.meta.status === tab) && (kind === "all" || i.kind === kind) && `${i.name} ${i.phone} ${i.ref} ${i.kindLabel}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="adm-tools">
        <Search value={q} onChange={setQ} label="Search name, phone or reference" />
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Form type" style={{ width: "auto", minWidth: 170 }}>
          <option value="all">All forms</option>
          {kinds.map((k) => <option key={k} value={k}>{items.find((i) => i.kind === k)?.kindLabel}</option>)}
        </select>
        <a className="adm-btn adm-btn--ghost" style={{ marginLeft: "auto" }} href="/api/admin/enquiries/export" download>Export CSV</a>
      </div>
      <div className="adm-tabs" role="group" aria-label="Filter by status">
        {[["all", "All"], ["new", "New"], ["contacted", "Contacted"], ["closed", "Closed"]].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}<b>{k === "all" ? items.length : items.filter((i) => i.meta.status === k).length}</b></button>
        ))}
      </div>
      <div className="adm-card">
        {shown.length ? (
          <div className="adm-list">
            {shown.map((i) => (
              <div key={i.ref} className="adm-row" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
                <div className="adm-row__t">
                  <b>{i.name || "No name given"} <span style={{ fontWeight: 400, color: "var(--mut)" }}>· {i.kindLabel}</span></b>
                  <span><Pill tone={TONE[i.meta.status]}>{LABEL[i.meta.status]}</Pill><span>{i.phone}</span><span>{i.ref}</span><span>{fmtStamp(i.at)}</span></span>
                </div>
                <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setOpen(i)}>Open</button>
              </div>
            ))}
          </div>
        ) : (
          <Empty title={items.length ? "No enquiries match" : "No enquiries yet"} text={items.length ? "Try another filter." : "Form submissions from the website will appear here."} />
        )}
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.kindLabel ?? ""}>
        {open && (
          <form key={open.ref} onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(() => api("PUT", `/api/admin/enquiries/${open.ref}`, { status: f.get("status"), notes: f.get("notes") }), "Enquiry updated").then((ok) => ok && setOpen(null));
          }}>
            <div className="adm-modal__body">
              <p style={{ color: "var(--mut)" }}>{open.ref} · {fmtStamp(open.at)}</p>
              <dl className="adm-kv">{open.data.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              <Field label="Status"><select name="status" defaultValue={open.meta.status}><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select></Field>
              <Field label="Notes"><textarea name="notes" defaultValue={open.meta.notes} maxLength={1000} rows={3} placeholder="Called on Monday, visit booked for Friday" /></Field>
              {open.meta.updatedAt && <small style={{ color: "var(--mut)" }}>Last updated by {open.meta.by}, {fmtStamp(open.meta.updatedAt)}</small>}
            </div>
            <footer className="adm-modal__foot">
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setOpen(null)}>Cancel</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>Save</button>
            </footer>
          </form>
        )}
      </Modal>
    </>
  );
}
