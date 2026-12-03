"use client";

import { useState, useTransition } from "react";
import { postClassNotice } from "@/lib/lms/actions";
import type { ClassNotice as N } from "@/lib/lms/types";

/** Post a notice to the class; it shows on the pupils' notice board in the student portal. */
export default function ClassNotice({ cls, recent }: { cls: string; recent: N[] }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="tp-notice">
      <form
        className="tp-form"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await postClassNotice({ cls, title, body });
            setMsg(r.ok ? `Posted to ${cls}'s notice board.` : r.error);
            if (r.ok) {
              setTitle("");
              setBody("");
            }
          });
        }}
      >
        <label className="tp-f">
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required placeholder="e.g. Lab coats on Thursday" />
        </label>
        <label className="tp-f">
          <span>Message</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2} maxLength={500} />
        </label>
        <div className="tp-form__end">
          <button type="submit" className="sx-btn sx-btn--solid" disabled={pending}>
            {pending ? "Posting…" : "Post notice"}
          </button>
          <p className="tp-msg" role="status">
            {msg}
          </p>
        </div>
      </form>
      <ul className="tp-notice__list">
        {recent.slice(0, 2).map((n) => (
          <li key={n.id}>
            <strong>{n.title}</strong>
            <span>{n.body}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
