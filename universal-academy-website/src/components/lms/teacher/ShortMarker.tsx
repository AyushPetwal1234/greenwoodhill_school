"use client";

import { useState, useTransition } from "react";
import { markShort, setQuizPublished } from "@/lib/lms/actions";

export type ShortItem = { attemptId: string; index: number; q: number; pupil: string; answer: string; model: string; max: number; marks?: number };

/** Mark short answers one by one (MCQ and true/false are already marked). */
export function ShortMarker({ items }: { items: ShortItem[] }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState<Record<string, number>>({});
  if (!items.length) return <p className="lx-empty">No short answers waiting.</p>;
  return (
    <ul className="lx-short">
      {items.map((it) => {
        const k = `${it.attemptId}:${it.index}`;
        const given = done[k] ?? it.marks;
        return (
          <li key={k} className={given !== undefined ? "is-done" : ""}>
            <p className="lx-short__who">
              <strong>{it.pupil}</strong> · Q{it.q}
            </p>
            <p className="lx-short__a">&ldquo;{it.answer || "No answer"}&rdquo;</p>
            <p className="lx-short__m">Model: {it.model}</p>
            <div className="lx-filters" role="group" aria-label={`Marks for ${it.pupil}, question ${it.q}`}>
              {Array.from({ length: it.max + 1 }, (_, m) => (
                <button
                  key={m}
                  type="button"
                  className={`sx-seg-btn${given === m ? " is-on" : ""}`}
                  aria-pressed={given === m}
                  disabled={pending}
                  onClick={() => {
                    setDone((d) => ({ ...d, [k]: m }));
                    start(async () => void (await markShort(it.attemptId, it.index, m)));
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function PublishToggle({ id, published }: { id: string; published: boolean }) {
  const [pending, start] = useTransition();
  return (
    <label className="lx-switch">
      <input type="checkbox" checked={published} disabled={pending} onChange={(e) => start(async () => void (await setQuizPublished(id, e.target.checked)))} />
      <span aria-hidden />
      <span className="lx-switch__l">{published ? "Published" : "Draft"}</span>
    </label>
  );
}
