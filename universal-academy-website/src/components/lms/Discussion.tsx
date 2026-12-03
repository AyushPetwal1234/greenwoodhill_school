"use client";

import { useState, useTransition } from "react";
import clsx from "clsx";
import { addPost, addReply, togglePin } from "@/lib/lms/actions";
import type { Post } from "@/lib/lms/types";
import Mono from "@/components/teacher/Mono";
import { fmtDateTime } from "./util";

/** A class feed: announcements and questions, pinned posts first, replies. Teachers can pin and announce. */
export default function Discussion({ courseId, posts, names, me, teacherName }: { courseId: string; posts: Post[]; names: Record<string, string>; me: "teacher" | string; teacherName: string }) {
  const [text, setText] = useState("");
  const [ann, setAnn] = useState(me === "teacher");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const isTeacher = me === "teacher";
  const who = (a: string) => (a === "teacher" ? teacherName : (names[a] ?? "A pupil"));
  const sorted = [...posts].sort((a, b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.at) - Date.parse(a.at));

  return (
    <div className="lx-disc">
      <form
        className="sx-tile lx-compose"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await addPost(courseId, text, ann);
            if (r.ok) {
              setText("");
              setErr("");
            } else setErr(r.error);
          });
        }}
      >
        <label className="tp-f">
          <span>{isTeacher ? "Post to the class" : "Ask or share something with the class"}</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1500} placeholder={isTeacher ? "An announcement, a reminder, a question…" : "Your question or idea"} />
        </label>
        <div className="tp-form__end">
          {isTeacher && (
            <label className="lx-switch">
              <input type="checkbox" checked={ann} onChange={(e) => setAnn(e.target.checked)} />
              <span aria-hidden />
              <span className="lx-switch__l">Announcement</span>
            </label>
          )}
          <button type="submit" className="sx-btn sx-btn--solid" disabled={pending}>
            {pending ? "Posting…" : "Post"}
          </button>
          <p className="tp-msg" role="alert">
            {err}
          </p>
        </div>
      </form>
      <ol className="lx-feed">
        {sorted.map((p) => (
          <li key={p.id} className={clsx("sx-tile lx-post", p.pinned && "is-pinned", p.announcement && "is-ann", p.author === "teacher" && "is-teacher")}>
            <header className="lx-post__head">
              {p.author === "teacher" ? <span className="tp-mono tp-mono--t" aria-hidden>MT</span> : <Mono id={p.author} name={who(p.author)} />}
              <div>
                <p className="lx-post__who">
                  {who(p.author)} {p.author === me && <small>(you)</small>}
                </p>
                <p className="lx-post__when">{fmtDateTime(p.at)}</p>
              </div>
              <span className="lx-post__tags">
                {p.pinned && <span className="sx-chip">Pinned</span>}
                {p.announcement && <span className="sx-chip sx-chip--due">Announcement</span>}
              </span>
              {isTeacher && (
                <button type="button" className="sx-icon-btn lx-post__pin" onClick={() => start(async () => void (await togglePin(p.id)))} aria-pressed={p.pinned} aria-label={p.pinned ? "Unpin post" : "Pin post"}>
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
                    <path d="M9 3h6l-1 6 3 3H7l3-3zM12 12v9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  </svg>
                </button>
              )}
            </header>
            <p className="lx-post__text">{p.text}</p>
            {p.replies.length > 0 && (
              <ul className="lx-replies">
                {p.replies.map((r) => (
                  <li key={r.id} className={r.author === "teacher" ? "is-teacher" : ""}>
                    <strong>{who(r.author)}</strong> <span>{r.text}</span>
                    <small>{fmtDateTime(r.at)}</small>
                  </li>
                ))}
              </ul>
            )}
            <ReplyBox postId={p.id} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function ReplyBox({ postId }: { postId: string }) {
  const [t, setT] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="lx-reply"
      onSubmit={(e) => {
        e.preventDefault();
        if (!t.trim()) return;
        start(async () => {
          const r = await addReply(postId, t);
          if (r.ok) setT("");
        });
      }}
    >
      <label className="sp-sr" htmlFor={`r-${postId}`}>
        Reply
      </label>
      <input id={`r-${postId}`} value={t} onChange={(e) => setT(e.target.value)} placeholder="Reply…" maxLength={1000} />
      <button type="submit" className="sx-btn" disabled={pending || !t.trim()}>
        Reply
      </button>
    </form>
  );
}
