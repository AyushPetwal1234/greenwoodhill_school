"use client";

import { createContext, useContext, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { subjectShort, subjectStyle } from "./subjects";

export type HomeworkRow = { id: string; subject: string; title: string; detail: string; dueLabel: string; dueDate: string; soon: boolean; fresh?: boolean };

type Ctx = {
  items: HomeworkRow[];
  done: Record<string, boolean>;
  toggle: (id: string) => void;
  error: string;
  /** The id ticked last, for the one-off burst animation. */
  burst: string | null;
};

const HomeworkCtx = createContext<Ctx | null>(null);
export const useHomework = () => {
  const c = useContext(HomeworkCtx);
  if (!c) throw new Error("HomeworkProvider missing");
  return c;
};

/** Holds the done ticks so the list, the stat tile and the command palette stay in step. Saves each tick to /api/student/homework. */
export function HomeworkProvider({ items, initial, children }: { items: HomeworkRow[]; initial: Record<string, boolean>; children: React.ReactNode }) {
  const router = useRouter();
  const [done, setDone] = useState(initial);
  const [error, setError] = useState("");
  const [burst, setBurst] = useState<string | null>(null);
  const t = useRef<number | undefined>(undefined);

  async function toggle(id: string) {
    const next = !done[id];
    setDone((d) => ({ ...d, [id]: next }));
    setError("");
    window.clearTimeout(t.current);
    setBurst(next ? id : null);
    if (next) t.current = window.setTimeout(() => setBurst(null), 900);
    try {
      const res = await fetch("/api/student/homework", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, done: next }),
      });
      const data = (await res.json().catch(() => ({}))) as { done?: Record<string, boolean>; error?: string };
      if (!res.ok || !data.done) throw Object.assign(new Error(data.error ?? "Couldn't save"), { status: res.status });
      setDone(data.done);
    } catch (e) {
      setDone((d) => ({ ...d, [id]: !next }));
      setBurst(null);
      const status = (e as { status?: number }).status;
      setError(status === 401 ? "Your session has ended. Please sign in again." : "Couldn't save that tick. Please try again.");
      if (status === 401) window.setTimeout(() => router.refresh(), 1600);
    }
  }

  return <HomeworkCtx.Provider value={{ items, done, toggle, error, burst }}>{children}</HomeworkCtx.Provider>;
}

/** The stat tile in the hero: homework left, with one dot per task. */
export function HomeworkStat() {
  const { items, done } = useHomework();
  const left = items.filter((i) => !done[i.id]).length;
  return (
    <>
      <span className="sx-stat__v">
        <span className="sx-num">
          <span className="sx-num__v" style={{ "--n": left } as React.CSSProperties} data-n={left} aria-hidden />
          <span className="sp-sr">{left}</span>
        </span>
      </span>
      <span className="sx-stat__l">Homework left</span>
      <span className="sx-dots" aria-hidden>
        {items.map((i) => (
          <span key={i.id} className={clsx(done[i.id] && "is-on")} style={subjectStyle(i.subject)} />
        ))}
      </span>
      <span className="sx-stat__n">
        {items.length - left} of {items.length} done
      </span>
    </>
  );
}

/** A liquid orb that fills as homework gets done. */
function Orb({ pct }: { pct: number }) {
  const y = 100 - pct; // water line in a 100-unit box
  return (
    <div className={clsx("sx-orb", pct >= 100 && "is-full")} style={{ "--lvl": `${y}%` } as React.CSSProperties} aria-hidden>
      <svg viewBox="0 0 100 100">
        <defs>
          <clipPath id="sx-orb-clip">
            <circle cx="50" cy="50" r="46" />
          </clipPath>
        </defs>
        <circle cx="50" cy="50" r="49" className="sx-orb__rim" />
        <g clipPath="url(#sx-orb-clip)">
          <g className="sx-orb__water">
            <path className="sx-orb__w1" d="M0 6 Q 12.5 0 25 6 T 50 6 T 75 6 T 100 6 T 125 6 T 150 6 T 175 6 T 200 6 V 200 H 0 Z" />
            <path className="sx-orb__w2" d="M0 8 Q 12.5 2 25 8 T 50 8 T 75 8 T 100 8 T 125 8 T 150 8 T 175 8 T 200 8 V 200 H 0 Z" />
          </g>
        </g>
      </svg>
      <span className="sx-orb__pct">
        {Math.round(pct)}
        <small>%</small>
      </span>
    </div>
  );
}

export function HomeworkList() {
  const { items, done, toggle, error, burst } = useHomework();
  const count = items.filter((i) => done[i.id]).length;
  const pct = (count / items.length) * 100;
  const all = count === items.length;
  return (
    <div className="sx-hw">
      <div className="sx-hw__top">
        <Orb pct={pct} />
        <div className="sx-hw__sum" aria-live="polite">
          {all ? (
            <>
              <p className="sx-hw__big">All done.</p>
              <p className="sx-hw__small">Every task for this week is ticked. Nice work.</p>
            </>
          ) : (
            <>
              <p className="sx-hw__big">
                {count} <span>of {items.length} done</span>
              </p>
              <p className="sx-hw__small">
                {items.filter((i) => i.soon && !done[i.id]).length || "None"} due by tomorrow. Tick a task when it&rsquo;s in your bag.
              </p>
            </>
          )}
        </div>
        {all && (
          <span className="sx-confetti" aria-hidden>
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} style={{ "--k": i } as React.CSSProperties} />
            ))}
          </span>
        )}
      </div>

      <ul className="sx-hw__list">
        {items.map((h) => {
          const isDone = !!done[h.id];
          return (
            <li key={h.id} className={clsx("sx-task", isDone && "is-done", h.soon && !isDone && "is-soon", burst === h.id && "is-burst")} style={subjectStyle(h.subject)}>
              <label className="sx-task__label">
                <input type="checkbox" className="sx-task__input" checked={isDone} onChange={() => toggle(h.id)} />
                <span className="sx-task__tick" aria-hidden>
                  <svg viewBox="0 0 24 24" width="16" height="16">
                    <path d="M5 12.5 10 17 19 7.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
                  </svg>
                  <span className="sx-task__burst">
                    {Array.from({ length: 8 }, (_, i) => (
                      <i key={i} style={{ "--k": i } as React.CSSProperties} />
                    ))}
                  </span>
                </span>
                <span className="sx-task__body">
                  <span className="sx-task__subj">
                    <span className="sx-dot" aria-hidden />
                    {subjectShort(h.subject)}
                    <span className="sp-sr"> ({h.subject})</span>
                  </span>
                  <span className="sx-task__title">
                    {h.title}
                    {h.fresh && <span className="sx-task__new">New</span>}
                  </span>
                  <span className="sx-task__detail">{h.detail}</span>
                </span>
                <span className="sx-task__due">
                  {isDone ? (
                    "Done"
                  ) : (
                    <>
                      <span className="sp-sr">Due </span>
                      <time dateTime={h.dueDate}>{h.dueLabel}</time>
                    </>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="sx-hw__err" role="alert" aria-live="assertive">
        {error}
      </p>
    </div>
  );
}
