"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, Confirm, Empty, Field, fmtDay, fmtSize, Modal, Pill, Search, useAction, useToast } from "./ui";
import { DOC_CATEGORIES, type DocMeta } from "@/lib/cms/types";

export type DocRow = DocMeta & { url: string; used: string[] };
type Item = { key: number; file: File; title: string; category: string; cls: string; visible: boolean; state: "ready" | "up" | "done" | "err"; pct: number; err: string };

const catLabel = (id: string) => DOC_CATEGORIES.find((c) => c.id === id)?.label ?? id;
const guess = (n: string) => (/syllabus/i.test(n) ? "syllabus" : /date.?sheet/i.test(n) ? "datesheet" : /fee/i.test(n) ? "fee" : /circular|notice/i.test(n) ? "circular" : "other");
const MAX = 8 * 1024 * 1024;

function xhrUpload(url: string, method: string, form: FormData, onPct: (n: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open(method, url);
    x.upload.onprogress = (e) => e.lengthComputable && onPct(Math.round((e.loaded / e.total) * 100));
    x.onload = () => {
      if (x.status === 401) window.location.replace(`${window.location.origin}/admin/login`);
      let msg = "Upload failed";
      try { msg = JSON.parse(x.responseText).error ?? msg; } catch {}
      if (x.status >= 200 && x.status < 300) resolve();
      else reject(new Error(msg));
    };
    x.onerror = () => reject(new Error("Network error. Check your connection."));
    x.send(form);
  });
}

export default function DocumentsClient({ docs }: { docs: DocRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const { run, busy } = useAction();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [items, setItems] = useState<Item[]>([]);
  const [over, setOver] = useState(false);
  const [edit, setEdit] = useState<DocRow | null>(null);
  const [del, setDel] = useState<DocRow | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const replace = useRef<HTMLInputElement>(null);
  const seq = useRef(0);

  const shown = docs.filter((d) => (cat === "all" || d.category === cat) && `${d.title} ${d.cls} ${d.filename}`.toLowerCase().includes(q.toLowerCase()));

  function add(files: FileList | File[]) {
    const next: Item[] = [];
    for (const f of Array.from(files)) {
      const big = f.size > MAX;
      next.push({ key: ++seq.current, file: f, title: f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "), category: guess(f.name), cls: "", visible: true, state: big ? "err" : "ready", pct: 0, err: big ? "Over 8 MB" : "" });
    }
    setItems((l) => [...l, ...next]);
  }
  const patch = (key: number, p: Partial<Item>) => setItems((l) => l.map((i) => (i.key === key ? { ...i, ...p } : i)));

  async function send(i: Item) {
    patch(i.key, { state: "up", pct: 0, err: "" });
    const f = new FormData();
    f.set("file", i.file);
    f.set("title", i.title);
    f.set("category", i.category);
    f.set("cls", i.cls);
    f.set("visible", String(i.visible));
    try {
      await xhrUpload("/api/admin/documents", "POST", f, (pct) => patch(i.key, { pct }));
      patch(i.key, { state: "done", pct: 100 });
      toast(`Uploaded “${i.title}”`);
      router.refresh();
      window.setTimeout(() => setItems((l) => l.filter((x) => x.key !== i.key)), 1600);
    } catch (e) {
      patch(i.key, { state: "err", err: e instanceof Error ? e.message : "Upload failed" });
    }
  }

  async function copy(d: DocRow) {
    const url = new URL(d.url, window.location.origin).toString();
    try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch { window.prompt("Copy this link", url); }
  }

  async function replaceFile(file: File) {
    if (!edit) return;
    const f = new FormData();
    f.set("file", file);
    await run(() => xhrUpload(`/api/admin/documents/${edit.id}`, "PUT", f, () => {}), "File replaced");
    setEdit(null);
  }

  return (
    <>
      <div className="adm-drop" data-over={over ? "" : undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="var(--g)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 16V5m0 0-4 4m4-4 4 4M5 15v4h14v-4" /></svg>
        <h3>Drop files here</h3>
        <p>PDF, JPG, PNG, XLSX or DOCX · up to 8 MB each</p>
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => input.current?.click()}>Choose files</button>
        <input ref={input} type="file" hidden multiple accept=".pdf,.jpg,.jpeg,.png,.xlsx,.docx" onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ""; }} />
      </div>

      {items.length > 0 && (
        <div className="adm-up" aria-label="Files ready to upload">
          {items.map((i) => (
            <div key={i.key} className="adm-card adm-up__i" data-err={i.state === "err" ? "" : undefined}>
              <b>{i.file.name} <span style={{ color: "var(--mut)", fontWeight: 400 }}>· {fmtSize(i.file.size)}</span></b>
              <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {i.state === "up" && <Pill tone="blue">{i.pct}%</Pill>}
                {i.state === "done" && <Pill tone="green">Uploaded</Pill>}
                {i.state === "err" && <Pill tone="red">{i.err}</Pill>}
                {i.state !== "up" && i.state !== "done" && <button type="button" className="adm-iconbtn" aria-label={`Remove ${i.file.name}`} onClick={() => setItems((l) => l.filter((x) => x.key !== i.key))}>×</button>}
              </span>
              {i.state === "ready" || (i.state === "err" && i.file.size <= MAX) ? (
                <div className="adm-up__fields">
                  <Field label="Title"><input type="text" value={i.title} maxLength={120} onChange={(e) => patch(i.key, { title: e.target.value })} /></Field>
                  <Field label="Category"><select value={i.category} onChange={(e) => patch(i.key, { category: e.target.value })}>{DOC_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field>
                  <Field label="Class (optional)"><input type="text" value={i.cls} maxLength={30} placeholder="Class X" onChange={(e) => patch(i.key, { cls: e.target.value })} /></Field>
                  <button type="button" className="adm-btn adm-btn--primary" onClick={() => send(i)}>Upload</button>
                </div>
              ) : null}
              <div className="adm-up__bar" role="progressbar" aria-valuenow={i.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress"><i style={{ width: `${i.pct}%` }} /></div>
            </div>
          ))}
        </div>
      )}

      <div className="adm-tools">
        <Search value={q} onChange={setQ} label="Search documents" />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category" style={{ width: "auto", minWidth: 180 }}>
          <option value="all">All categories</option>
          {DOC_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <span style={{ color: "var(--mut)", fontSize: 13.5 }}>{shown.length} of {docs.length}</span>
      </div>

      <div className="adm-card">
        {shown.length ? (
          <div className="adm-list">
            {shown.map((d) => (
              <div key={d.id} className="adm-row">
                <span className="adm-ico" data-ext={d.ext}>{d.ext}</span>
                <div className="adm-row__t">
                  <b title={d.title}>{d.title}</b>
                  <span>
                    <span>{catLabel(d.category)}</span>
                    {d.cls && <span>{d.cls}</span>}
                    <span>{fmtSize(d.size)}</span>
                    <span>{fmtDay(d.updatedAt.slice(0, 10))}</span>
                    {d.visible ? <Pill tone="green">Visible</Pill> : <Pill tone="grey">Hidden</Pill>}
                    {d.used.length > 0 && <Pill tone="blue">Used in {d.used.length}</Pill>}
                  </span>
                </div>
                <div className="adm-row__act">
                  <a className="adm-btn adm-btn--ghost adm-btn--sm" href={d.url} target="_blank" rel="noopener noreferrer">View</a>
                  <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => copy(d)}>Copy link</button>
                  <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setEdit(d)}>Edit</button>
                  <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setDel(d)} aria-label={`Delete ${d.title}`}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        ) : docs.length ? (
          <Empty title="No documents match" text="Try a different word or category." />
        ) : (
          <Empty title="No documents yet" text="Drop your first file above. Start with the mandatory public disclosure documents." />
        )}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit document">
        {edit && (
          <form key={edit.id} onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(() => api("PATCH", `/api/admin/documents/${edit.id}`, { title: f.get("title"), category: f.get("category"), cls: f.get("cls"), visible: f.get("visible") === "on" }), "Document saved").then((ok) => ok && setEdit(null));
          }}>
            <div className="adm-modal__body">
              <Field label="Title (also the file name people download)"><input type="text" name="title" defaultValue={edit.title} maxLength={120} required /></Field>
              <div className="adm-grid2">
                <Field label="Category"><select name="category" defaultValue={edit.category}>{DOC_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field>
                <Field label="Class (optional)"><input type="text" name="cls" defaultValue={edit.cls} maxLength={30} /></Field>
              </div>
              <label className="adm-check"><input type="checkbox" name="visible" defaultChecked={edit.visible} /> Visible on the site. Untick to hide the file and its link.</label>
              <div className="adm-rule">Current file: {edit.filename} · {fmtSize(edit.size)}{edit.used.length ? ` · used in ${edit.used.join(", ")}` : ""}</div>
              <div>
                <button type="button" className="adm-btn adm-btn--ghost" onClick={() => replace.current?.click()} disabled={busy}>Replace the file…</button>
                <input ref={replace} type="file" hidden accept=".pdf,.jpg,.jpeg,.png,.xlsx,.docx" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) replaceFile(f); }} />
                <small style={{ display: "block", color: "var(--mut)", marginTop: 6 }}>The link stays the same, so everything that uses it shows the new file.</small>
              </div>
            </div>
            <footer className="adm-modal__foot">
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setEdit(null)}>Cancel</button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>Save</button>
            </footer>
          </form>
        )}
      </Modal>

      <Confirm
        open={!!del}
        title="Delete this document?"
        text={del ? <>“{del.title}” will be removed for good.{del.used.length ? ` It is used in: ${del.used.join(", ")}. Those places will lose the link.` : ""}</> : ""}
        action="Delete"
        danger
        onCancel={() => setDel(null)}
        onConfirm={() => { const d = del!; setDel(null); run(() => api("DELETE", `/api/admin/documents/${d.id}`), "Document deleted"); }}
      />
    </>
  );
}
