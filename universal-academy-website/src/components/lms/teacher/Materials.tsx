"use client";

import { useRef, useState, useTransition } from "react";
import clsx from "clsx";
import { addMaterial, deleteMaterial, reorderMaterials, setChapter, updateMaterial } from "@/lib/lms/actions";
import type { Chapter, Material } from "@/lib/lms/types";
import Md from "../md";
import { fmtDate, kb } from "../util";

const KIND_LABEL: Record<Material["kind"], string> = { note: "Note", link: "Link", video: "Video", file: "File" };

export function KindIcon({ kind }: { kind: Material["kind"] }) {
  const p = {
    note: "M6 4h9l4 4v12H6zM14 4v5h5M9 13h7M9 17h5",
    link: "M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1",
    video: "M4 6h11v12H4zM15 10l5-3v10l-5-3",
    file: "M7 3h7l5 5v13H7zM14 3v5h5",
  }[kind];
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden className="lx-kind">
      <path d={p} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Chapters with coverage toggles, and each chapter's materials: add, reorder (drag or buttons), publish, delete. */
export default function MaterialsBoard({
  courseId,
  chapters,
  covered,
  current,
  materials,
}: {
  courseId: string;
  chapters: Chapter[];
  covered: string[];
  current: string | null;
  materials: Material[];
}) {
  const [sel, setSel] = useState(current ?? chapters[0]?.id);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const chapter = chapters.find((c) => c.id === sel)!;
  const items = materials.filter((m) => m.chapterId === sel).sort((a, b) => a.order - b.order);
  const [drag, setDrag] = useState<string | null>(null);
  // A local order while a reorder is saving; once the server's order changes, the server wins again.
  const key = `${sel}|${items.map((m) => `${m.id}:${m.order}`).join(",")}`;
  const [local, setLocal] = useState<{ key: string; ids: string[] } | null>(null);
  const order = local && local.key === key ? local.ids : items.map((m) => m.id);
  const shown = order.map((id) => items.find((m) => m.id === id)).filter((m): m is Material => !!m);
  for (const m of items) if (!order.includes(m.id)) shown.push(m);

  function move(id: string, to: number) {
    const ids = shown.map((m) => m.id).filter((x) => x !== id);
    ids.splice(Math.max(0, Math.min(ids.length, to)), 0, id);
    setLocal({ key, ids });
    start(async () => void (await reorderMaterials(courseId, sel, ids)));
  }

  return (
    <div className="lx-mat">
      <aside className="sx-tile lx-chapters" aria-labelledby="lx-ch-h">
        <h2 id="lx-ch-h" className="lx-h">
          <span className="sx-tile__k">Syllabus</span>
          <span className="sx-tile__t">
            {covered.length} of {chapters.length} chapters
          </span>
        </h2>
        <span className="lx-progress" style={{ "--p": (covered.length / chapters.length).toFixed(3) } as React.CSSProperties} aria-hidden>
          <span />
        </span>
        <ol className="lx-chlist">
          {chapters.map((c) => {
            const done = covered.includes(c.id);
            const n = materials.filter((m) => m.chapterId === c.id).length;
            return (
              <li key={c.id} className={clsx("lx-ch", done && "is-done", c.id === current && "is-now", c.id === sel && "is-sel")}>
                <button
                  type="button"
                  className="lx-ch__tick"
                  aria-pressed={done}
                  aria-label={`${done ? "Mark not covered" : "Mark covered"}: chapter ${c.n}, ${c.title}`}
                  onClick={() => start(async () => void (await setChapter(courseId, c.id, !done)))}
                  disabled={pending}
                >
                  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
                    <path d="M5 12.5 10 17 19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button type="button" className="lx-ch__name" onClick={() => setSel(c.id)} aria-current={c.id === sel ? "true" : undefined}>
                  <span className="lx-ch__n">{c.n}</span>
                  <span className="lx-ch__t">{c.title}</span>
                  {c.id === current && <span className="sx-chip lx-ch__now">Now</span>}
                  <span className="lx-ch__c">{n}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>

      <section className="sx-tile lx-items" aria-labelledby="lx-items-h">
        <header className="lx-items__head">
          <h2 id="lx-items-h" className="lx-h">
            <span className="sx-tile__k">Chapter {chapter.n}</span>
            <span className="sx-tile__t">{chapter.title}</span>
          </h2>
          {chapter.id !== current && (
            <button type="button" className="sx-btn" onClick={() => start(async () => void (await setChapter(courseId, chapter.id, covered.includes(chapter.id), true)))} disabled={pending}>
              Teaching this now
            </button>
          )}
        </header>

        {shown.length ? (
          <ol className="lx-list" aria-label={`Materials for chapter ${chapter.n}`}>
            {shown.map((m, i) => (
              <li
                key={m.id}
                className={clsx("lx-item", !m.published && "is-draft", drag === m.id && "is-drag")}
                draggable
                onDragStart={(e) => {
                  setDrag(m.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={() => setDrag(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (drag && drag !== m.id) move(drag, i);
                  setDrag(null);
                }}
              >
                <span className="lx-item__grip" aria-hidden>
                  ⋮⋮
                </span>
                <KindIcon kind={m.kind} />
                <div className="lx-item__body">
                  <p className="lx-item__title">
                    {m.title} {!m.published && <span className="sx-chip">Draft</span>}
                  </p>
                  <p className="lx-item__meta">
                    {KIND_LABEL[m.kind]} · added {fmtDate(m.at)}
                    {m.file && <> · {m.file.name} ({kb(m.file.size)})</>}
                    {m.placeholder && <> · sample placeholder, no file behind it</>}
                  </p>
                  {m.kind === "note" && m.body && (
                    <details className="lx-item__note">
                      <summary>Show note</summary>
                      <Md text={m.body} />
                    </details>
                  )}
                  {(m.kind === "link" || m.kind === "video") && m.url && (
                    <a className="sx-link lx-item__url" href={m.url} target="_blank" rel="noopener noreferrer">
                      {m.url.replace(/^https?:\/\//, "").slice(0, 60)}
                      <span className="sp-sr"> (opens in a new tab)</span>
                    </a>
                  )}
                  {m.kind === "file" && m.file && !m.placeholder && (
                    <a className="sx-link lx-item__url" href={`/api/lms/file/${m.file.id}`} target="_blank" rel="noopener noreferrer">
                      Open file
                    </a>
                  )}
                </div>
                <div className="lx-item__ctl">
                  <label className="lx-switch">
                    <input type="checkbox" checked={m.published} onChange={(e) => start(async () => void (await updateMaterial(m.id, { published: e.target.checked })))} />
                    <span aria-hidden />
                    <span className="lx-switch__l">{m.published ? "Published" : "Draft"}</span>
                  </label>
                  <span className="lx-item__move">
                    <button type="button" className="sx-icon-btn" onClick={() => move(m.id, i - 1)} disabled={i === 0 || pending} aria-label={`Move up: ${m.title}`}>
                      ↑
                    </button>
                    <button type="button" className="sx-icon-btn" onClick={() => move(m.id, i + 1)} disabled={i === shown.length - 1 || pending} aria-label={`Move down: ${m.title}`}>
                      ↓
                    </button>
                    <button type="button" className="sx-icon-btn" onClick={() => start(async () => void (await deleteMaterial(m.id)))} aria-label={`Delete: ${m.title}`}>
                      ×
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="lx-empty">Nothing here yet. Add a note, a link or a file below.</p>
        )}

        <AddMaterial courseId={courseId} chapterId={sel} onDone={setMsg} />
        <p className="tp-msg" role="status">
          {msg}
        </p>
      </section>
    </div>
  );
}

function AddMaterial({ courseId, chapterId, onDone }: { courseId: string; chapterId: string; onDone: (m: string) => void }) {
  const [kind, setKind] = useState<Material["kind"]>("note");
  const [body, setBody] = useState("");
  const [preview, setPreview] = useState(false);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const ta = useRef<HTMLTextAreaElement>(null);

  function wrap(before: string, after = before, linePrefix = false) {
    const el = ta.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const next = linePrefix ? value.slice(0, a) + before + value.slice(a) : value.slice(0, a) + before + value.slice(a, b) + after + value.slice(b);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.selectionStart = a + before.length;
      el.selectionEnd = b + before.length;
    });
  }

  return (
    <form
      ref={form}
      className="lx-add"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("kind", kind);
        fd.set("courseId", courseId);
        fd.set("chapterId", chapterId);
        if (kind === "note") fd.set("body", body);
        start(async () => {
          const r = await addMaterial(fd);
          if (r.ok) {
            form.current?.reset();
            setBody("");
            setErr("");
            onDone("Added.");
          } else setErr(r.error);
        });
      }}
    >
      <fieldset className="lx-add__kinds">
        <legend>Add to this chapter</legend>
        {(["note", "link", "video", "file"] as const).map((k) => (
          <label key={k} className={clsx("sx-seg-btn", kind === k && "is-on")}>
            <input type="radio" name="kindPick" value={k} checked={kind === k} onChange={() => setKind(k)} className="sp-sr" />
            <KindIcon kind={k} /> {KIND_LABEL[k]}
          </label>
        ))}
      </fieldset>
      <label className="tp-f">
        <span>Title</span>
        <input name="title" required maxLength={140} placeholder={kind === "note" ? "e.g. Alcohols: key points" : kind === "file" ? "e.g. Worksheet 12.3" : "e.g. Lab video: esterification"} />
      </label>
      {kind === "note" && (
        <div className="lx-editor">
          <div className="lx-editor__bar" role="toolbar" aria-label="Formatting">
            <button type="button" onClick={() => wrap("**")} aria-label="Bold">
              <b>B</b>
            </button>
            <button type="button" onClick={() => wrap("*")} aria-label="Italic">
              <i>I</i>
            </button>
            <button type="button" onClick={() => wrap("\n## ", "", true)} aria-label="Heading">
              H
            </button>
            <button type="button" onClick={() => wrap("\n- ", "", true)} aria-label="Bulleted list">
              •
            </button>
            <button type="button" onClick={() => wrap("\n1. ", "", true)} aria-label="Numbered list">
              1.
            </button>
            <button type="button" className={clsx("lx-editor__pv", preview && "is-on")} onClick={() => setPreview((p) => !p)} aria-pressed={preview}>
              Preview
            </button>
          </div>
          {preview ? (
            <div className="lx-editor__preview">{body ? <Md text={body} /> : <p className="lx-empty">Nothing to preview yet.</p>}</div>
          ) : (
            <textarea ref={ta} aria-label="Note" value={body} onChange={(e) => setBody(e.target.value)} rows={6} maxLength={6000} placeholder={"## Key points\n- Ethanol: C₂H₅OH, the –OH group\n- **Esterification**: acid + alcohol → ester + water"} />
          )}
        </div>
      )}
      {(kind === "link" || kind === "video") && (
        <label className="tp-f">
          <span>{kind === "video" ? "Video address" : "Web address"}</span>
          <input name="url" type="url" required placeholder="https://" />
        </label>
      )}
      {kind === "file" && (
        <label className="tp-f">
          <span>File (PDF, image or text, up to 900 KB)</span>
          <input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" required />
        </label>
      )}
      <div className="tp-form__end">
        <label className="lx-switch">
          <input type="checkbox" name="published" defaultChecked />
          <span aria-hidden />
          <span className="lx-switch__l">Publish to pupils now</span>
        </label>
        <button type="submit" className="sx-btn sx-btn--solid" disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </button>
        <p className="tp-msg" role="alert">
          {err}
        </p>
      </div>
    </form>
  );
}
