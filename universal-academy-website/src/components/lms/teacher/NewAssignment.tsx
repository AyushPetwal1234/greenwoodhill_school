"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createAssignment } from "@/lib/lms/actions";
import type { Chapter, Material } from "@/lib/lms/types";

/** Create an assignment: instructions, due date, max marks, attached materials, publish now or keep as draft. */
export default function NewAssignment({ courseId, chapters, current, materials, minDate, defaultDue, base }: { courseId: string; chapters: Chapter[]; current: string | null; materials: Material[]; minDate: string; defaultDue: string; base: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [chapterId, setChapterId] = useState(current ?? chapters[0].id);
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [due, setDue] = useState(defaultDue);
  const [max, setMax] = useState(10);
  const [att, setAtt] = useState<string[]>([]);
  const [pub, setPub] = useState(true);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const mats = materials.filter((m) => m.chapterId === chapterId);

  if (!open)
    return (
      <button type="button" className="sx-btn sx-btn--solid" onClick={() => setOpen(true)}>
        + New assignment
      </button>
    );

  return (
    <form
      className="sx-tile lx-new"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await createAssignment({ courseId, chapterId, title, instructions, due, maxMarks: max, materialIds: att, published: pub });
          if (r.ok) router.push(`${base}/${r.id}`);
          else setErr(r.error);
        });
      }}
    >
      <h2 className="lx-h">
        <span className="sx-tile__k">New</span>
        <span className="sx-tile__t">Assignment</span>
      </h2>
      <div className="tp-form__row">
        <label className="tp-f">
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={140} placeholder="e.g. Soap-making lab report" />
        </label>
        <label className="tp-f">
          <span>Chapter</span>
          <select value={chapterId} onChange={(e) => (setChapterId(e.target.value), setAtt([]))}>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.n}. {c.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="tp-f">
        <span>Instructions</span>
        <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={4} required maxLength={3000} placeholder="What pupils should do, how to submit, and how it will be marked." />
      </label>
      <div className="tp-form__row tp-form__row--3">
        <label className="tp-f">
          <span>Due</span>
          <input type="date" value={due} min={minDate} onChange={(e) => setDue(e.target.value)} required />
        </label>
        <label className="tp-f">
          <span>Max marks</span>
          <input type="number" min={1} max={100} value={max} onChange={(e) => setMax(Number(e.target.value))} required />
        </label>
        <label className="lx-switch lx-switch--field">
          <input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} />
          <span aria-hidden />
          <span className="lx-switch__l">{pub ? "Publish now" : "Save as draft"}</span>
        </label>
      </div>
      {mats.length > 0 && (
        <fieldset className="lx-attach">
          <legend>Attach materials from this chapter</legend>
          {mats.map((m) => (
            <label key={m.id} className="sp-check">
              <input type="checkbox" checked={att.includes(m.id)} onChange={(e) => setAtt((a) => (e.target.checked ? [...a, m.id] : a.filter((x) => x !== m.id)))} />
              <span className="sp-check__box" aria-hidden />
              {m.title}
            </label>
          ))}
        </fieldset>
      )}
      <div className="tp-form__end">
        <button type="submit" className="sx-btn sx-btn--solid" disabled={pending}>
          {pending ? "Creating…" : pub ? "Create and publish" : "Save draft"}
        </button>
        <button type="button" className="sx-btn" onClick={() => setOpen(false)}>
          Cancel
        </button>
        <p className="tp-msg" role="alert">
          {err}
        </p>
      </div>
    </form>
  );
}
