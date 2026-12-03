"use client";

import { useRef, useState, useTransition } from "react";
import { submitAssignment } from "@/lib/lms/actions";

/** Hand in an assignment: a written answer and/or one file (PDF or photo). Can be updated until it's returned. */
export default function SubmitWork({ assignmentId, existing }: { assignmentId: string; existing?: { text: string; fileName?: string } }) {
  const [text, setText] = useState(existing?.text ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="lx-submit"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("assignmentId", assignmentId);
        fd.set("text", text);
        start(async () => {
          const r = await submitAssignment(fd);
          setMsg(r.ok ? { ok: true, t: existing ? "Updated. Your teacher sees the new version." : "Handed in. Your teacher can see it now." } : { ok: false, t: r.error });
          const file = form.current?.querySelector<HTMLInputElement>("input[type=file]");
          if (r.ok && file) file.value = "";
        });
      }}
    >
      <label className="tp-f">
        <span>Your answer</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} maxLength={4000} placeholder="Type your answer, or attach a photo or PDF of your notebook below." />
      </label>
      <label className="tp-f">
        <span>Attach a file (PDF or photo, up to 900 KB){existing?.fileName ? ` · now: ${existing.fileName}` : ""}</span>
        <input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" />
      </label>
      <div className="tp-form__end">
        <button type="submit" className="sx-btn sx-btn--solid" disabled={pending}>
          {pending ? "Handing in…" : existing ? "Update my work" : "Hand in"}
        </button>
        <p className={msg?.ok ? "tp-msg is-ok" : "tp-msg"} role="status">
          {msg?.t}
        </p>
      </div>
    </form>
  );
}
