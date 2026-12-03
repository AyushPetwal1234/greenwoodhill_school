"use client";

import { useState } from "react";
import { api, Confirm, Empty, Field, fmtDay, Modal, Pill, Search, useAction } from "./ui";
import { VOICE_CATEGORIES, type VoiceRecord } from "@/lib/cms/types";

type Post = VoiceRecord & { points: number };
type House = { id: string; name: string; color: string; points: number };
const CATS: Record<string, string> = { writing: "Writing", science: "Science", sport: "Sport", art: "Art", trip: "Trips" };
const HOUSES = ["Green", "Orange", "Yellow", "Blue"];

export default function VoicesAdmin({ posts, houses, rules }: { posts: Post[]; houses: House[]; rules: { published: number; featured: number; pick: number; cap: number } }) {
  const { run, busy } = useAction();
  const [tab, setTab] = useState<"pending" | "published" | "returned" | "all">("pending");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [edit, setEdit] = useState<Post | null>(null);
  const [del, setDel] = useState<Post | null>(null);
  const [err, setErr] = useState("");
  const n = (s: string) => posts.filter((p) => p.status === s).length;
  const shown = posts.filter((p) => (tab === "all" || p.status === tab) && `${p.title} ${p.firstName} ${p.cls} ${p.body}`.toLowerCase().includes(q.toLowerCase()));
  const act = (p: Post, body: object, ok: string) => run(() => api("PATCH", `/api/admin/voices/${p.id}`, body), ok);

  async function submit(action: "save" | "approve" | "return", form: HTMLFormElement) {
    const f = new FormData(form);
    setErr("");
    const body = { action, title: f.get("title"), body: f.get("body"), category: f.get("category"), firstName: f.get("firstName"), cls: f.get("cls"), house: f.get("house"), consent: f.get("consent") === "on", editorNote: f.get("editorNote") };
    try {
      await api("PATCH", `/api/admin/voices/${edit!.id}`, body);
      setEdit(null);
      await run(async () => {}, action === "approve" ? "Published. Points added to the house." : action === "return" ? "Sent back to the student" : "Saved");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save");
    }
  }

  return (
    <>
      <div className="adm-card adm-card--pad" style={{ marginBottom: 18 }}>
        <h2 className="adm-h2">House cup right now</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "12px 0" }}>
          {[...houses].sort((a, b) => b.points - a.points).map((h) => (
            <span key={h.id} className="adm-pill adm-pill--grey" style={{ height: 32, padding: "0 14px", fontSize: 14 }}>
              <i style={{ width: 10, height: 10, borderRadius: 5, background: h.color, display: "inline-block" }} aria-hidden /> {h.name} <b>{h.points}</b>
            </span>
          ))}
        </div>
        <p className="adm-rule">Publishing earns {rules.published} points for the writer&apos;s house, featuring +{rules.featured}, editor&apos;s pick +{rules.pick}. At most {rules.cap} posts a month per child count. Parent consent must be on file before anything is published.</p>
      </div>
      <div className="adm-tabs" role="group" aria-label="Filter posts">
        {([["pending", "Pending"], ["published", "Published"], ["returned", "Sent back"], ["all", "All"]] as const).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}<b>{k === "all" ? posts.length : n(k)}</b></button>
        ))}
      </div>
      <div className="adm-tools"><Search value={q} onChange={setQ} label="Search posts or authors" /></div>

      {shown.length ? shown.map((p) => (
        <article key={p.id} className="adm-card adm-post">
          <div className="adm-post__meta">
            <Pill tone={p.status === "published" ? "green" : p.status === "pending" ? "orange" : "grey"}>{p.status === "published" ? "Published" : p.status === "pending" ? "Pending" : "Sent back"}</Pill>
            {p.featured && <Pill tone="blue">Writer of the month</Pill>}
            {p.pick && <Pill tone="blue">Editor&apos;s pick</Pill>}
            {p.status === "published" && p.points > 0 && <Pill tone="green">+{p.points} points</Pill>}
            <span><b style={{ color: "var(--ink)" }}>{p.firstName}, {p.cls}</b> · {p.house} house · {CATS[p.category]} · {fmtDay(p.submittedAt.slice(0, 10))}</span>
          </div>
          <h3>{p.title}</h3>
          <p className="adm-post__body" data-open={open[p.id] ? "" : undefined}>{p.body}</p>
          <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" style={{ justifySelf: "start" }} onClick={() => setOpen((o) => ({ ...o, [p.id]: !o[p.id] }))} aria-expanded={!!open[p.id]}>{open[p.id] ? "Show less" : "Read all"}</button>
          {p.editorNote && <p className="adm-rule" style={{ background: "var(--o-t)", color: "#8a2c00" }}>Note to student: {p.editorNote}</p>}
          {!p.consent && p.status !== "published" && <p style={{ color: "var(--red)", fontSize: 13.5, fontWeight: 600 }}>Parent consent not on file yet. Tick it in Edit before publishing.</p>}
          <div className="adm-post__act">
            <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => { setErr(""); setEdit(p); }}>Edit{p.status !== "published" ? " and review" : ""}</button>
            {p.status === "pending" && <button type="button" className="adm-btn adm-btn--primary adm-btn--sm" disabled={busy} onClick={() => act(p, { action: "approve" }, "Published. Points added to the house.")}>Approve and publish</button>}
            {p.status === "published" && (
              <>
                <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" disabled={busy} onClick={() => act(p, { action: p.featured ? "unfeature" : "feature" }, p.featured ? "Removed as writer of the month" : "Featured as writer of the month")}>{p.featured ? "Remove feature" : "Feature (writer of the month)"}</button>
                <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" disabled={busy} onClick={() => act(p, { action: p.pick ? "unpick" : "pick" }, p.pick ? "Pick removed" : "Marked as editor's pick")}>{p.pick ? "Remove pick" : "Editor's pick"}</button>
                <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" disabled={busy} onClick={() => act(p, { action: "unpublish" }, "Back to pending. Points removed.")}>Unpublish</button>
              </>
            )}
            <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setDel(p)}>Delete</button>
          </div>
        </article>
      )) : (
        <div className="adm-card"><Empty title={tab === "pending" ? "Nothing waiting" : "No posts here"} text={tab === "pending" ? "New posts from the student portal appear here for review." : "Try another tab or search."} /></div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Review post" wide>
        {edit && (
          <form key={edit.id} onSubmit={(e) => e.preventDefault()}>
            <div className="adm-modal__body">
              {err && <p className="adm-err" role="alert">{err}</p>}
              <Field label="Title"><input type="text" name="title" defaultValue={edit.title} maxLength={100} /></Field>
              <Field label="Post"><textarea name="body" defaultValue={edit.body} rows={9} maxLength={4000} /></Field>
              <div className="adm-grid2" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
                <Field label="First name only" hint="No surname."><input type="text" name="firstName" defaultValue={edit.firstName} maxLength={20} /></Field>
                <Field label="Class"><input type="text" name="cls" defaultValue={edit.cls} maxLength={12} placeholder="VIII-B" /></Field>
                <Field label="House"><select name="house" defaultValue={edit.house}>{HOUSES.map((h) => <option key={h}>{h}</option>)}</select></Field>
                <Field label="Topic"><select name="category" defaultValue={edit.category}>{VOICE_CATEGORIES.map((c) => <option key={c} value={c}>{CATS[c]}</option>)}</select></Field>
              </div>
              <label className="adm-check"><input type="checkbox" name="consent" defaultChecked={edit.consent} /> Parent consent on file for this child. Required before publishing.</label>
              <Field label="Note to the student (needed if you send it back)"><textarea name="editorNote" defaultValue={edit.editorNote} rows={2} maxLength={400} style={{ minHeight: 64 }} /></Field>
              <p className="adm-rule">Posts show a first name and class only, with no photo of the child.</p>
            </div>
            <footer className="adm-modal__foot">
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setEdit(null)}>Cancel</button>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={(e) => submit("return", e.currentTarget.form!)}>Send back</button>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={(e) => submit("save", e.currentTarget.form!)}>Save</button>
              {edit.status !== "published" && <button type="button" className="adm-btn adm-btn--primary" onClick={(e) => submit("approve", e.currentTarget.form!)}>Approve and publish</button>}
            </footer>
          </form>
        )}
      </Modal>
      <Confirm open={!!del} title="Delete this post?" text={del ? `“${del.title}” by ${del.firstName} will be removed, and any house points it earned are taken back.` : ""} action="Delete" danger onCancel={() => setDel(null)} onConfirm={() => { const d = del!; setDel(null); run(() => api("DELETE", `/api/admin/voices/${d.id}`), "Post deleted"); }} />
    </>
  );
}
