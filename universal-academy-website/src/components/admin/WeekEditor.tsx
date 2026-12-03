"use client";

import { useRef, useState } from "react";
import { api, Empty, Field, Modal, Search, useAction, useToast } from "./ui";
import type { Week, WeekDay } from "@/lib/cms/types";

type Lib = { key: string; src: string; alt: string; tags: string[] };
type Up = { id: string; title: string; src: string };

export default function WeekEditor({ week, library, uploads }: { week: Week; library: Lib[]; uploads: Up[] }) {
  const { run, busy } = useAction();
  const toast = useToast();
  const [w, setW] = useState({ week: String(week.week), range: week.range, note: week.note });
  const [days, setDays] = useState<WeekDay[]>(week.days);
  const [extra, setExtra] = useState<Up[]>(uploads);
  const [pick, setPick] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const [up, setUp] = useState(false);

  const thumb = (src: string, w = 256) => (src.startsWith("/media/") ? `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=85` : src);
  const lib = new Map(library.map((l) => [l.key, l]));
  const srcOf = (d: WeekDay) => (d.docId ? extra.find((u) => u.id === d.docId)?.src : lib.get(d.image)?.src) ?? "";
  const set = (i: number, p: Partial<WeekDay>) => setDays((l) => l.map((d, n) => (n === i ? { ...d, ...p } : d)));
  const shown = library.filter((l) => `${l.key} ${l.alt} ${l.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase()));

  async function upload(f: File) {
    setUp(true);
    try {
      const form = new FormData();
      form.set("file", f);
      form.set("title", `Week photo ${f.name.replace(/\.[^.]+$/, "")}`.slice(0, 100));
      form.set("category", "other");
      const res = await fetch("/api/admin/documents", { method: "POST", body: form });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Upload failed");
      if (!["jpg", "png"].includes(d.document.ext)) throw new Error("Choose a JPG or PNG photo");
      const u = { id: d.document.id, title: d.document.title, src: `/files/${d.document.id}/${encodeURIComponent(d.document.filename)}` };
      setExtra((l) => [u, ...l]);
      if (pick !== null) set(pick, { docId: u.id, image: "" });
      setPick(null);
      toast("Photo uploaded");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed", "err");
    } finally {
      setUp(false);
    }
  }

  return (
    <>
      <section className="adm-card adm-card--pad" style={{ marginBottom: 18 }}>
        <div className="adm-grid2" style={{ gridTemplateColumns: "120px 1fr 2fr" }}>
          <Field label="Week no."><input type="number" min={1} max={53} value={w.week} onChange={(e) => setW({ ...w, week: e.target.value })} /></Field>
          <Field label="Dates"><input type="text" value={w.range} maxLength={40} onChange={(e) => setW({ ...w, range: e.target.value })} /></Field>
          <Field label="Small note under the stories"><input type="text" value={w.note} maxLength={200} onChange={(e) => setW({ ...w, note: e.target.value })} /></Field>
        </div>
      </section>

      <div className="adm-days">
        {days.map((d, i) => (
          <section key={i} className="adm-card adm-day" aria-label={`${d.day} ${d.date}`}>
            <div className="adm-day__img" style={{ backgroundImage: srcOf(d) ? `url(${thumb(srcOf(d), 640)})` : undefined }}>
              <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setPick(i)}>Change photo</button>
            </div>
            <div className="adm-grid2" style={{ gridTemplateColumns: "90px 1fr" }}>
              <Field label="Day"><input type="text" value={d.day} maxLength={10} onChange={(e) => set(i, { day: e.target.value })} /></Field>
              <Field label="Date"><input type="text" value={d.date} maxLength={20} onChange={(e) => set(i, { date: e.target.value })} /></Field>
            </div>
            <Field label="Title"><input type="text" value={d.title} maxLength={100} onChange={(e) => set(i, { title: e.target.value })} /></Field>
            <Field label="Caption (who took part)"><input type="text" value={d.who} maxLength={80} onChange={(e) => set(i, { who: e.target.value })} /></Field>
            {days.length > 1 && <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setDays((l) => l.filter((_, n) => n !== i))}>Remove this day</button>}
          </section>
        ))}
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
        <button type="button" className="adm-btn adm-btn--primary" disabled={busy} onClick={() => run(() => api("PUT", "/api/admin/week", { ...w, days }), "Week saved. It is live on both home pages.")}>Save week</button>
        {days.length < 7 && <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setDays((l) => [...l, { day: "New", date: "", title: "", who: "", image: library[0]?.key ?? "", docId: "" }])}>+ Add a day</button>}
      </div>

      <Modal open={pick !== null} onClose={() => setPick(null)} title="Choose a photo" wide>
        <div className="adm-modal__body">
          <div className="adm-tools" style={{ margin: 0 }}>
            <Search value={q} onChange={setQ} label="Search photos, e.g. sports" />
            <button type="button" className="adm-btn adm-btn--ghost" disabled={up} onClick={() => file.current?.click()}>{up ? "Uploading…" : "Upload a new photo"}</button>
            <input ref={file} type="file" hidden accept=".jpg,.jpeg,.png" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} />
          </div>
          {extra.length > 0 && (
            <>
              <h3 className="adm-h2" style={{ fontSize: 14 }}>Your uploads</h3>
              <div className="adm-media">
                {extra.map((u) => (
                  <button key={u.id} type="button" aria-label={u.title} aria-pressed={pick !== null && days[pick]?.docId === u.id} onClick={() => { set(pick!, { docId: u.id, image: "" }); setPick(null); }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u.src} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </>
          )}
          <h3 className="adm-h2" style={{ fontSize: 14 }}>School photo library</h3>
          {shown.length ? (
            <div className="adm-media">
              {shown.map((l) => (
                <button key={l.key} type="button" aria-label={l.alt} title={l.alt} aria-pressed={pick !== null && !days[pick]?.docId && days[pick]?.image === l.key} onClick={() => { set(pick!, { image: l.key, docId: "" }); setPick(null); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumb(l.src)} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          ) : (
            <Empty title="No photos match" text="Try another word, or upload your own." />
          )}
        </div>
      </Modal>
    </>
  );
}
