"use client";

import { useMemo, useState, useTransition } from "react";
import clsx from "clsx";
import { remindMissing, returnSubmission } from "@/lib/lms/actions";
import { STATUS_LABEL, type SubStatus } from "@/lib/lms/grade";
import type { Submission } from "@/lib/lms/types";
import Mono from "@/components/teacher/Mono";
import { fmtDateTime, kb } from "../util";

export type InboxRow = { pupil: { id: string; roll: number; name: string }; status: SubStatus; late: boolean; sub?: Submission; reminded?: string };

const FILTERS: { k: "all" | "mark" | SubStatus; label: string }[] = [
  { k: "all", label: "All" },
  { k: "mark", label: "To mark" },
  { k: "late", label: "Late" },
  { k: "missing", label: "Missing" },
  { k: "returned", label: "Returned" },
];
const QUICK = ["Well done!", "Neat and clear.", "Show your working.", "Revise the key terms.", "See me after class."];

/** Submissions inbox: filter, open a submission, mark and comment, return it; remind everyone missing. */
export default function Inbox({ assignment, rows }: { assignment: { id: string; maxMarks: number; due: string; title: string }; rows: InboxRow[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["k"]>("mark");
  const toMark = (r: InboxRow) => (r.status === "submitted" || r.status === "late") && !!r.sub;
  const list = useMemo(
    () => rows.filter((r) => (filter === "all" ? true : filter === "mark" ? toMark(r) : filter === "late" ? r.late : r.status === filter)),
    [rows, filter],
  );
  const [openId, setOpenId] = useState<string | null>(list[0]?.pupil.id ?? null);
  const open = rows.find((r) => r.pupil.id === openId);
  const first = rows.find((r) => r.pupil.id === openId);
  const [marks, setMarks] = useState(first?.sub?.marks !== undefined ? String(first.sub.marks) : "");
  const [comment, setComment] = useState(first?.sub?.comment ?? "");
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();

  const counts = {
    returned: rows.filter((r) => r.status === "returned").length,
    mark: rows.filter(toMark).length,
    missing: rows.filter((r) => r.status === "missing").length,
    open: rows.filter((r) => r.status === "open").length,
  };
  const late = rows.filter((r) => r.late).length;
  const missingNotReminded = rows.filter((r) => (r.status === "missing" || r.status === "open") && !r.reminded).length;

  function pick(r: InboxRow) {
    setOpenId(r.pupil.id);
    setMarks(r.sub?.marks !== undefined ? String(r.sub.marks) : "");
    setComment(r.sub?.comment ?? "");
    setMsg("");
  }

  function giveBack() {
    if (!open?.sub) return;
    const m = Number(marks);
    if (marks === "" || !Number.isFinite(m)) return setMsg("Enter the marks first.");
    start(async () => {
      const r = await returnSubmission(open.sub!.id, m, comment);
      if (!r.ok) return setMsg(r.error);
      const name = open.pupil.name.split(" ")[0];
      const next = rows.find((x) => toMark(x) && x.pupil.id !== open.pupil.id);
      if (next) pick(next);
      setMsg(`Returned to ${name}.${next ? ` Next: ${next.pupil.name.split(" ")[0]}.` : ""}`);
    });
  }

  return (
    <div className="lx-inbox">
      <section className="sx-tile lx-inbox__sum" aria-label="Submission summary">
        <div className="lx-stack" role="img" aria-label={`${counts.returned} returned, ${counts.mark} to mark, ${counts.missing} missing, ${counts.open} not yet due`}>
          {(["returned", "mark", "missing", "open"] as const).map((k) => (
            <span key={k} className={`is-${k}`} style={{ flexGrow: counts[k] || 0.0001 }} />
          ))}
        </div>
        <ul className="lx-stack__legend">
          <li className="is-returned">
            <b>{counts.returned}</b> returned
          </li>
          <li className="is-mark">
            <b>{counts.mark}</b> to mark
          </li>
          <li className="is-missing">
            <b>{counts.missing}</b> missing
          </li>
          {counts.open > 0 && (
            <li className="is-open">
              <b>{counts.open}</b> not handed in yet
            </li>
          )}
          <li>
            <b>{late}</b> late
          </li>
        </ul>
        <button
          type="button"
          className="sx-btn"
          disabled={pending || !missingNotReminded}
          onClick={() =>
            start(async () => {
              const r = await remindMissing(assignment.id);
              setNote(r.ok ? `Reminder queued for ${r.count} pupil${r.count === 1 ? "" : "s"} (a sample: nothing is sent).` : r.error);
            })
          }
        >
          {missingNotReminded ? `Remind ${missingNotReminded} who haven't handed in` : "Everyone reminded"}
        </button>
        <p className="tp-msg" role="status">
          {note}
        </p>
      </section>

      <section className="sx-tile lx-inbox__list" aria-label="Pupils">
        <div className="lx-filters" role="group" aria-label="Show">
          {FILTERS.map((f) => (
            <button key={f.k} type="button" className={clsx("sx-seg-btn", filter === f.k && "is-on")} aria-pressed={filter === f.k} onClick={() => setFilter(f.k)}>
              {f.label}
            </button>
          ))}
        </div>
        <ul className="lx-sublist">
          {list.map((r) => (
            <li key={r.pupil.id}>
              <button type="button" className={clsx("lx-subrow", `is-${r.status}`, r.pupil.id === openId && "is-sel")} onClick={() => pick(r)} aria-current={r.pupil.id === openId ? "true" : undefined}>
                <Mono id={r.pupil.id} name={r.pupil.name} />
                <span className="lx-subrow__who">
                  {r.pupil.name}
                  <small>Roll {r.pupil.roll}</small>
                </span>
                <span className="lx-subrow__st">
                  {r.status === "returned" ? `${r.sub?.marks}/${assignment.maxMarks}` : STATUS_LABEL[r.status]}
                  {r.late && r.status !== "late" && <small>late</small>}
                  {r.reminded && (r.status === "missing" || r.status === "open") && <small>reminded</small>}
                </span>
              </button>
            </li>
          ))}
          {!list.length && <li className="lx-empty">Nothing here.</li>}
        </ul>
      </section>

      <section className="sx-tile lx-inbox__view" aria-live="polite" aria-label="Submission">
        {open ? (
          <>
            <header className="lx-view__head">
              <Mono id={open.pupil.id} name={open.pupil.name} />
              <div>
                <p className="lx-view__name">{open.pupil.name}</p>
                <p className="lx-view__meta">
                  Roll {open.pupil.roll} · {open.sub ? `handed in ${fmtDateTime(open.sub.at)}` : STATUS_LABEL[open.status]}
                  {open.late && <span className="sx-chip sx-chip--due">Late</span>}
                </p>
              </div>
            </header>
            {open.sub ? (
              <>
                <blockquote className="lx-answer">{open.sub.text || <em>No written answer; see the file.</em>}</blockquote>
                {open.sub.file && (
                  <a className="lx-file" href={`/api/lms/file/${open.sub.file.id}`} target="_blank" rel="noopener noreferrer">
                    {open.sub.file.name} · {kb(open.sub.file.size)}
                  </a>
                )}
                <div className="lx-grade">
                  <label className="tp-f lx-grade__m">
                    <span>Marks</span>
                    <span className="lx-grade__in">
                      <input inputMode="decimal" value={marks} onChange={(e) => /^\d{0,3}(\.5?)?$/.test(e.target.value) && setMarks(e.target.value)} aria-describedby="lx-max" />
                      <span id="lx-max">/ {assignment.maxMarks}</span>
                    </span>
                  </label>
                  <label className="tp-f">
                    <span>Comment</span>
                    <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} maxLength={800} />
                  </label>
                  <div className="lx-quick" role="group" aria-label="Quick comments">
                    {QUICK.map((q) => (
                      <button key={q} type="button" className="sx-chip lx-quick__b" onClick={() => setComment((c) => (c ? `${c} ${q}` : q))}>
                        {q}
                      </button>
                    ))}
                  </div>
                  <div className="tp-form__end">
                    <button type="button" className="sx-btn sx-btn--solid" onClick={giveBack} disabled={pending}>
                      {pending ? "Returning…" : open.status === "returned" ? "Update and return" : "Return to pupil"}
                    </button>
                    <p className="tp-msg" role="status">
                      {msg}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <p className="lx-empty">
                Nothing handed in yet.{open.reminded ? ` Reminded ${fmtDateTime(open.reminded)}.` : ""}
              </p>
            )}
          </>
        ) : (
          <p className="lx-empty">Pick a pupil to see their work.</p>
        )}
      </section>
    </div>
  );
}
