"use client";

import { useState, useTransition } from "react";
import { addQuickHomework, deleteQuickHomework } from "@/lib/lms/actions";
import type { QuickHomework as Hw } from "@/lib/lms/types";
import { subjectStyle } from "@/components/student/subjects";

export const HW_TITLE_ID = "tp-hw-title";

/** Set homework in a few seconds. Homework for X-B appears in the sample pupil's portal straight away. */
export default function QuickHomework({ classes, defaultDue, minDue, recent, studentHref }: { classes: { cls: string; subject: string }[]; defaultDue: string; minDue: string; recent: Hw[]; studentHref: string }) {
  const [cls, setCls] = useState(classes[0]?.cls ?? "X-B");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [due, setDue] = useState(defaultDue);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; cls?: string } | null>(null);
  const [pending, start] = useTransition();
  const subject = classes.find((c) => c.cls === cls)?.subject ?? "Chemistry";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await addQuickHomework({ cls, subject, title, detail, due });
      if (r.ok) {
        setMsg({ ok: true, text: `Sent to ${cls}.`, cls });
        setTitle("");
        setDetail("");
      } else setMsg({ ok: false, text: r.error });
    });
  }

  return (
    <div className="tp-hw">
      <form className="tp-form" onSubmit={submit}>
        <div className="tp-form__row">
          <label className="tp-f">
            <span>Class</span>
            <select value={cls} onChange={(e) => setCls(e.target.value)}>
              {classes.map((c) => (
                <option key={c.cls} value={c.cls}>
                  {c.cls} · {c.subject}
                </option>
              ))}
            </select>
          </label>
          <label className="tp-f">
            <span>Due</span>
            <input type="date" value={due} min={minDue} onChange={(e) => setDue(e.target.value)} required />
          </label>
        </div>
        <label className="tp-f">
          <span>Title</span>
          <input id={HW_TITLE_ID} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Exercise 4.2, questions 1–6" maxLength={120} required />
        </label>
        <label className="tp-f">
          <span>Details (optional)</span>
          <textarea value={detail} onChange={(e) => setDetail(e.target.value)} rows={2} maxLength={400} placeholder="What to do, and what to bring" />
        </label>
        <div className="tp-form__end">
          <button type="submit" className="sx-btn sx-btn--solid" disabled={pending}>
            {pending ? "Sending…" : "Send to class"}
          </button>
          <p className={msg?.ok ? "tp-msg is-ok" : "tp-msg"} role="status">
            {msg?.text}{" "}
            {msg?.ok && msg.cls === "X-B" && (
              <a className="sx-link" href={studentHref}>
                See it in Ishita&rsquo;s portal
              </a>
            )}
          </p>
        </div>
      </form>
      {recent.length > 0 && (
        <ul className="tp-hw__list" aria-label="Homework you set">
          {recent.slice(0, 4).map((h) => (
            <li key={h.id} style={subjectStyle(h.subject)}>
              <span className="sx-dot" aria-hidden />
              <span className="tp-hw__t">
                <strong>{h.cls}</strong> · {h.title}
              </span>
              <span className="tp-hw__due">due {new Date(`${h.due}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</span>
              <button type="button" className="tp-x" onClick={() => start(async () => void (await deleteQuickHomework(h.id)))} aria-label={`Remove homework: ${h.title}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
