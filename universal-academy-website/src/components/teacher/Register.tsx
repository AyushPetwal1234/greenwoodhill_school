"use client";

import { useEffect, useState, useTransition } from "react";
import clsx from "clsx";
import { submitRegister } from "@/lib/lms/actions";
import type { RegisterMark } from "@/lib/lms/types";
import Mono from "./Mono";

export type RosterRow = { id: string; roll: number; name: string };
export const ALL_PRESENT_EVENT = "tp:all-present";

const NEXT: Record<string, RegisterMark> = { "": "P", P: "A", A: "L", L: "P" };
const WORD: Record<RegisterMark, string> = { P: "present", A: "absent", L: "on leave" };
const R = 44;
const CIRC = 2 * Math.PI * R;

/** The register as a tap grid: tap a pupil to cycle present → absent → leave. One tap marks everyone present. */
export default function Register({ cls, date, dateLabel, roster, initial, submittedAt }: { cls: string; date: string; dateLabel: string; roster: RosterRow[]; initial: Record<string, RegisterMark>; submittedAt: string | null }) {
  const [marks, setMarks] = useState<Record<string, RegisterMark>>(initial);
  const [saved, setSaved] = useState<string | null>(submittedAt);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  const count = (m: RegisterMark) => roster.filter((p) => marks[p.id] === m).length;
  const p = count("P"), a = count("A"), l = count("L");
  const left = roster.length - p - a - l;

  function allPresent() {
    setMarks(Object.fromEntries(roster.map((r) => [r.id, marks[r.id] === "A" || marks[r.id] === "L" ? marks[r.id] : "P"])));
    setDirty(true);
    setMsg("");
  }
  useEffect(() => {
    const on = () => allPresent();
    window.addEventListener(ALL_PRESENT_EVENT, on);
    return () => window.removeEventListener(ALL_PRESENT_EVENT, on);
  });

  function tap(id: string) {
    setMarks((m) => ({ ...m, [id]: NEXT[m[id] ?? ""] }));
    setDirty(true);
    setMsg("");
  }

  function submit() {
    if (left) {
      setMsg(`${left} still to mark. Tap them, or use "All present" first.`);
      return;
    }
    start(async () => {
      const r = await submitRegister(cls, marks, date);
      if (r.ok) {
        setSaved(new Date().toISOString());
        setDirty(false);
        setMsg(a ? `Register saved. In the real system, parents of the ${a} absent pupil${a > 1 ? "s" : ""} get an SMS; this sample sends nothing.` : "Register saved. Everyone's in.");
      } else setMsg(r.error);
    });
  }

  // ring segments: present, leave, absent
  const segs = [
    { n: p, cls: "is-p" },
    { n: l, cls: "is-l" },
    { n: a, cls: "is-a" },
  ];
  let off = 0;
  const time = saved ? new Date(saved).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : null;

  return (
    <div className="tp-reg">
      <div className="tp-reg__top">
        <div className="tp-ring" role="img" aria-label={`${p} present, ${a} absent, ${l} on leave, ${left} not marked, of ${roster.length}`}>
          <svg viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r={R} className="tp-ring__bg" />
            {segs.map((s) => {
              const len = (s.n / roster.length) * CIRC;
              const el = <circle key={s.cls} cx="50" cy="50" r={R} className={clsx("tp-ring__seg", s.cls)} strokeDasharray={`${len} ${CIRC - len}`} strokeDashoffset={-off} />;
              off += len;
              return el;
            })}
          </svg>
          <span className="tp-ring__v">
            {p}
            <small>/{roster.length}</small>
          </span>
        </div>
        <div className="tp-reg__sum">
          <p className="tp-reg__date">{dateLabel}</p>
          <ul className="tp-reg__legend">
            <li className="is-p">{p} present</li>
            <li className="is-a">{a} absent</li>
            <li className="is-l">{l} leave</li>
            {left > 0 && <li>{left} to mark</li>}
          </ul>
          <p className="tp-reg__state" aria-live="polite">
            {saved && !dirty ? <>Submitted at {time}</> : dirty ? "Not saved yet" : "Not taken yet"}
          </p>
        </div>
        <div className="tp-reg__btns">
          <button type="button" className="sx-btn" onClick={allPresent} disabled={pending}>
            All present
          </button>
          <button type="button" className="sx-btn sx-btn--solid" onClick={submit} disabled={pending || (!dirty && !!saved)}>
            {pending ? "Saving…" : saved && !dirty ? "Saved" : saved ? "Update" : "Submit"}
          </button>
        </div>
      </div>

      <ul className="tp-reg__grid" aria-label={`Register for ${cls}`}>
        {roster.map((r) => {
          const m = marks[r.id];
          return (
            <li key={r.id}>
              <button type="button" className={clsx("tp-pupil", m && `is-${m}`)} onClick={() => tap(r.id)} aria-label={`Roll ${r.roll}, ${r.name}: ${m ? WORD[m] : "not marked"}. Press to change.`}>
                <Mono id={r.id} name={r.name} />
                <span className="tp-pupil__roll" aria-hidden>
                  {r.roll}
                </span>
                <span className="tp-pupil__name" aria-hidden>
                  {r.name.split(" ")[0]} {r.name.split(" ")[1]?.[0]}.
                </span>
                <span className="tp-pupil__mark" aria-hidden>
                  {m ?? ""}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="tp-msg" role="status">
        {msg}
      </p>
    </div>
  );
}
