"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { createQuiz } from "@/lib/lms/actions";
import type { Chapter } from "@/lib/lms/types";

type Draft =
  | { key: number; kind: "mcq"; text: string; options: string[]; answer: number; marks: number }
  | { key: number; kind: "tf"; text: string; answer: boolean; marks: number }
  | { key: number; kind: "short"; text: string; answer: string; marks: number };

const KINDS = { mcq: "Multiple choice", tf: "True / false", short: "Short answer" } as const;
let seq = 1;
const blank = (kind: Draft["kind"]): Draft =>
  kind === "mcq" ? { key: seq++, kind, text: "", options: ["", "", "", ""], answer: 0, marks: 1 } : kind === "tf" ? { key: seq++, kind, text: "", answer: true, marks: 1 } : { key: seq++, kind, text: "", answer: "", marks: 2 };

/** Quiz builder: MCQ, true/false and short answers; MCQ and T/F are marked automatically. */
export default function QuizBuilder({ courseId, chapters, current, minDate, defaultClose, base }: { courseId: string; chapters: Chapter[]; current: string | null; minDate: string; defaultClose: string; base: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [chapterId, setChapterId] = useState(current ?? chapters[0].id);
  const [timed, setTimed] = useState(true);
  const [mins, setMins] = useState(10);
  const [closes, setCloses] = useState(defaultClose);
  const [qs, setQs] = useState<Draft[]>(() => [blank("mcq")]);
  const [pub, setPub] = useState(true);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const total = qs.reduce((s, q) => s + (Number(q.marks) || 0), 0);

  const upd = (key: number, patch: Partial<Draft>) => setQs((all) => all.map((q) => (q.key === key ? ({ ...q, ...patch } as Draft) : q)));
  const move = (i: number, d: number) =>
    setQs((all) => {
      const next = [...all];
      const [x] = next.splice(i, 1);
      next.splice(Math.max(0, Math.min(next.length, i + d)), 0, x);
      return next;
    });

  if (!open)
    return (
      <button type="button" className="sx-btn sx-btn--solid" onClick={() => setOpen(true)}>
        + New quiz
      </button>
    );

  return (
    <form
      className="sx-tile lx-new lx-qb"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await createQuiz({ courseId, chapterId, title, timeLimit: timed ? mins : null, closes, questions: qs, published: pub });
          if (r.ok) router.push(`${base}/${r.id}`);
          else setErr(r.error);
        });
      }}
    >
      <h2 className="lx-h">
        <span className="sx-tile__k">New quiz · {qs.length} question{qs.length === 1 ? "" : "s"} · {total} marks</span>
        <span className="sx-tile__t">Quiz builder</span>
      </h2>
      <div className="tp-form__row">
        <label className="tp-f">
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={140} placeholder="e.g. Soaps and detergents: check" />
        </label>
        <label className="tp-f">
          <span>Chapter</span>
          <select value={chapterId} onChange={(e) => setChapterId(e.target.value)}>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.n}. {c.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="tp-form__row tp-form__row--3">
        <label className="lx-switch lx-switch--field">
          <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
          <span aria-hidden />
          <span className="lx-switch__l">Timer</span>
        </label>
        <label className="tp-f">
          <span>Minutes</span>
          <input type="number" min={1} max={120} value={mins} disabled={!timed} onChange={(e) => setMins(Number(e.target.value))} />
        </label>
        <label className="tp-f">
          <span>Closes</span>
          <input type="date" value={closes} min={minDate} onChange={(e) => setCloses(e.target.value)} required />
        </label>
      </div>

      <ol className="lx-qlist">
        {qs.map((q, i) => (
          <li key={q.key} className="lx-q">
            <div className="lx-q__head">
              <span className="lx-q__n">Q{i + 1}</span>
              <span className="sx-chip">{KINDS[q.kind]}</span>
              <label className="lx-q__marks">
                <input type="number" min={1} max={10} value={q.marks} onChange={(e) => upd(q.key, { marks: Number(e.target.value) })} aria-label={`Marks for question ${i + 1}`} />
                marks
              </label>
              <span className="lx-q__ctl">
                <button type="button" className="sx-icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move question ${i + 1} up`}>
                  ↑
                </button>
                <button type="button" className="sx-icon-btn" onClick={() => move(i, 1)} disabled={i === qs.length - 1} aria-label={`Move question ${i + 1} down`}>
                  ↓
                </button>
                <button type="button" className="sx-icon-btn" onClick={() => setQs((all) => all.filter((x) => x.key !== q.key))} disabled={qs.length === 1} aria-label={`Delete question ${i + 1}`}>
                  ×
                </button>
              </span>
            </div>
            <label className="tp-f">
              <span className="sp-sr">Question {i + 1}</span>
              <textarea value={q.text} onChange={(e) => upd(q.key, { text: e.target.value })} rows={2} maxLength={400} placeholder="Question" required />
            </label>
            {q.kind === "mcq" && (
              <fieldset className="lx-q__opts">
                <legend className="sp-sr">Options for question {i + 1}; choose the right one</legend>
                {q.options.map((o, k) => (
                  <div key={k} className={clsx("lx-opt", q.answer === k && "is-right")}>
                    <label className="lx-opt__pick">
                      <input type="radio" name={`ans-${q.key}`} checked={q.answer === k} onChange={() => upd(q.key, { answer: k })} />
                      <span className="sp-sr">Option {k + 1} is correct</span>
                      <span aria-hidden>{String.fromCharCode(65 + k)}</span>
                    </label>
                    <input value={o} onChange={(e) => upd(q.key, { options: q.options.map((x, j) => (j === k ? e.target.value : x)) })} placeholder={`Option ${String.fromCharCode(65 + k)}`} aria-label={`Option ${String.fromCharCode(65 + k)}`} maxLength={160} />
                    {q.options.length > 2 && (
                      <button type="button" className="tp-x" onClick={() => upd(q.key, { options: q.options.filter((_, j) => j !== k), answer: q.answer >= k && q.answer > 0 ? q.answer - 1 : q.answer })} aria-label={`Remove option ${String.fromCharCode(65 + k)}`}>
                        ×
                      </button>
                    )}
                  </div>
                ))}
                {q.options.length < 6 && (
                  <button type="button" className="sx-link lx-opt__add" onClick={() => upd(q.key, { options: [...q.options, ""] })}>
                    + Option
                  </button>
                )}
              </fieldset>
            )}
            {q.kind === "tf" && (
              <div className="lx-filters" role="group" aria-label="Correct answer">
                {[true, false].map((v) => (
                  <button key={String(v)} type="button" className={clsx("sx-seg-btn", q.answer === v && "is-on")} aria-pressed={q.answer === v} onClick={() => upd(q.key, { answer: v })}>
                    {v ? "True" : "False"}
                  </button>
                ))}
              </div>
            )}
            {q.kind === "short" && (
              <label className="tp-f">
                <span>Model answer (you mark these yourself)</span>
                <input value={q.answer} onChange={(e) => upd(q.key, { answer: e.target.value })} maxLength={400} />
              </label>
            )}
          </li>
        ))}
      </ol>
      <div className="lx-qb__add" role="group" aria-label="Add a question">
        {(Object.keys(KINDS) as Draft["kind"][]).map((k) => (
          <button key={k} type="button" className="sx-btn" onClick={() => setQs((all) => [...all, blank(k)])}>
            + {KINDS[k]}
          </button>
        ))}
      </div>
      <div className="tp-form__end">
        <label className="lx-switch">
          <input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} />
          <span aria-hidden />
          <span className="lx-switch__l">{pub ? "Publish to pupils" : "Keep as draft"}</span>
        </label>
        <button type="submit" className="sx-btn sx-btn--solid" disabled={pending}>
          {pending ? "Saving…" : "Save quiz"}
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
