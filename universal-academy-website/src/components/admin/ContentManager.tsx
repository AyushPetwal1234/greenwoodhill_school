"use client";

import { useState } from "react";
import { api, Confirm, Empty, Field, fmtDay, Modal, Pill, Search, useAction } from "./ui";
import { EVENT_KINDS, NOTICE_CATEGORIES, type Notice, type SchoolEvent } from "@/lib/cms/types";

export type DocOpt = { id: string; title: string; ext: string };
type Item = Notice | SchoolEvent;
const todayIso = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

function state(i: Item, t: string): { label: string; tone: "green" | "orange" | "grey" | "blue" | "red" } {
  const end = "endDate" in i ? i.endDate || i.date : "";
  if (i.status === "draft") return { label: "Draft", tone: "grey" };
  if ((i.expiresAt && i.expiresAt < t) || (end && end < t)) return { label: "Expired", tone: "red" };
  if (i.publishAt && i.publishAt > t) return { label: `Scheduled ${fmtDay(i.publishAt)}`, tone: "blue" };
  return { label: "Live", tone: "green" };
}

export default function ContentManager({ kind, items, docs }: { kind: "notices" | "events"; items: Item[]; docs: DocOpt[] }) {
  const { run, busy } = useAction();
  const isN = kind === "notices";
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("all");
  const [edit, setEdit] = useState<Item | "new" | null>(null);
  const [del, setDel] = useState<Item | null>(null);
  const t = todayIso();
  const rows = items.map((i) => ({ i, s: state(i, t) }));
  const shown = rows.filter(({ i, s }) => (tab === "all" || s.label.toLowerCase().startsWith(tab)) && `${i.title} ${"category" in i ? i.category : i.kind}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (isN ? 0 : (a.i as SchoolEvent).date.localeCompare((b.i as SchoolEvent).date)));
  const count = (k: string) => rows.filter(({ s }) => s.label.toLowerCase().startsWith(k)).length;
  const cur = edit && edit !== "new" ? edit : null;
  const v = <K extends string>(k: K, d = "") => ((cur as unknown as Record<string, string>)?.[k] ?? d);

  return (
    <>
      <div className="adm-tools">
        <Search value={q} onChange={setQ} label={`Search ${kind}`} />
        <button type="button" className="adm-btn adm-btn--primary" style={{ marginLeft: "auto" }} onClick={() => setEdit("new")}>+ New {isN ? "notice" : "event"}</button>
      </div>
      <div className="adm-tabs" role="group" aria-label="Filter by state">
        {[["all", "All"], ["live", "Live"], ["scheduled", "Scheduled"], ["draft", "Drafts"], ["expired", "Expired"]].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}<b>{k === "all" ? rows.length : count(k === "draft" ? "draft" : k)}</b></button>
        ))}
      </div>
      <div className="adm-card">
        {shown.length ? (
          <div className="adm-list">
            {shown.map(({ i, s }) => (
              <div key={i.id} className="adm-row" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
                <div className="adm-row__t">
                  <b title={i.title}>{i.title}</b>
                  <span>
                    <Pill tone={s.tone}>{s.label}</Pill>
                    <span>{"category" in i ? i.category : i.kind}</span>
                    <span>{"endDate" in i ? `${fmtDay(i.date)}${i.endDate ? ` to ${fmtDay(i.endDate)}` : ""}` : fmtDay(i.date)}</span>
                    {i.expiresAt && <span>Expires {fmtDay(i.expiresAt)}</span>}
                    {i.docId && <Pill tone="blue">Attachment</Pill>}
                  </span>
                </div>
                <div className="adm-row__act">
                  <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setEdit(i)}>Edit</button>
                  <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setDel(i)} aria-label={`Delete ${i.title}`}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        ) : items.length ? (
          <Empty title="Nothing here" text="No items match this filter." />
        ) : (
          <Empty title={`No ${kind} yet`} text="Create the first one. It appears on the site as soon as it is live." />
        )}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={cur ? `Edit ${isN ? "notice" : "event"}` : `New ${isN ? "notice" : "event"}`} wide>
        {edit && (
          <form key={cur?.id ?? "new"} onSubmit={(e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget).entries());
            const body = { ...f, status: f.status === "on" ? "published" : "draft" };
            run(() => (cur ? api("PATCH", `/api/admin/${kind}/${cur.id}`, body) : api("POST", `/api/admin/${kind}`, body)), "Saved").then((ok) => ok && setEdit(null));
          }}>
            <div className="adm-modal__body">
              <Field label="Title"><input type="text" name="title" defaultValue={v("title")} maxLength={140} required /></Field>
              {isN ? (
                <Field label="Details" hint="Plain text. Line breaks are kept."><textarea name="body" defaultValue={v("body")} maxLength={1200} rows={4} /></Field>
              ) : (
                <Field label="Short detail"><input type="text" name="detail" defaultValue={v("detail")} maxLength={160} placeholder="e.g. Grades IV to XI" /></Field>
              )}
              <div className="adm-grid2">
                {isN ? (
                  <Field label="Category"><select name="category" defaultValue={v("category", "General")}>{NOTICE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
                ) : (
                  <Field label="Type"><select name="kind" defaultValue={v("kind", "Event")}>{EVENT_KINDS.map((c) => <option key={c}>{c}</option>)}</select></Field>
                )}
                <Field label={isN ? "Date shown" : "Date"}><input type="date" name="date" defaultValue={v("date", todayIso())} required /></Field>
                {!isN && <Field label="End date (optional)"><input type="date" name="endDate" defaultValue={v("endDate")} /></Field>}
                <Field label="Publish on (optional)" hint="Leave empty to publish now. A future date schedules it."><input type="date" name="publishAt" defaultValue={v("publishAt")} /></Field>
                <Field label="Expires on (optional)" hint="Drops off the site after this date."><input type="date" name="expiresAt" defaultValue={v("expiresAt")} /></Field>
              </div>
              <Field label="Attachment (optional)" hint="From Documents. Upload there first.">
                <select name="docId" defaultValue={v("docId")}>
                  <option value="">No attachment</option>
                  {docs.map((d) => <option key={d.id} value={d.id}>{d.title} ({d.ext.toUpperCase()})</option>)}
                </select>
              </Field>
              <label className="adm-check"><input type="checkbox" name="status" defaultChecked={cur ? cur.status === "published" : true} /> Published. Untick to keep it as a draft.</label>
            </div>
            <footer className="adm-modal__foot">
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setEdit(null)}>Cancel</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>Save</button>
            </footer>
          </form>
        )}
      </Modal>
      <Confirm open={!!del} title={`Delete this ${isN ? "notice" : "event"}?`} text={del ? `“${del.title}” will be removed from the site and cannot be brought back.` : ""} action="Delete" danger onCancel={() => setDel(null)} onConfirm={() => { const d = del!; setDel(null); run(() => api("DELETE", `/api/admin/${kind}/${d.id}`), "Deleted"); }} />
    </>
  );
}
