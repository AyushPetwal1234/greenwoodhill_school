"use client";

import { useState, useTransition } from "react";
import { requestLeave } from "@/lib/lms/actions";
import type { Leave } from "@/lib/lms/types";

const fmt = (d: string) => new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Leave balance as meters, plus a request form (sample: requests stay "pending"). */
export default function LeaveTile({ balance, requests, minDate }: { balance: { key: string; label: string; total: number; used: number }[]; requests: Leave[]; minDate: string }) {
  const [type, setType] = useState("CL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="tp-leave">
      <ul className="tp-leave__bal">
        {balance.map((b) => (
          <li key={b.key}>
            <span className="tp-leave__k">{b.label}</span>
            <span className="tp-leave__v">
              {b.total - b.used}
              <small> of {b.total} left</small>
            </span>
            <span className="sx-meter" aria-hidden>
              <span style={{ "--p": ((b.total - b.used) / b.total).toFixed(3) } as React.CSSProperties} />
            </span>
          </li>
        ))}
      </ul>
      <form
        className="tp-form"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await requestLeave({ type, from, to, reason });
            setMsg(r.ok ? "Request sent to the Principal's office." : r.error);
            if (r.ok) {
              setFrom("");
              setTo("");
              setReason("");
            }
          });
        }}
      >
        <div className="tp-form__row tp-form__row--3">
          <label className="tp-f">
            <span>Type</span>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {balance.map((b) => (
                <option key={b.key} value={b.key}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          <label className="tp-f">
            <span>From</span>
            <input type="date" value={from} min={minDate} onChange={(e) => setFrom(e.target.value)} required />
          </label>
          <label className="tp-f">
            <span>To</span>
            <input type="date" value={to} min={from || minDate} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        <label className="tp-f">
          <span>Reason</span>
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Optional" />
        </label>
        <div className="tp-form__end">
          <button type="submit" className="sx-btn" disabled={pending}>
            {pending ? "Sending…" : "Request leave"}
          </button>
          <p className="tp-msg" role="status">
            {msg}
          </p>
        </div>
      </form>
      {requests.length > 0 && (
        <ul className="tp-leave__reqs">
          {requests.slice(0, 3).map((l) => (
            <li key={l.id}>
              <span className="sx-chip">{l.type}</span> {fmt(l.from)}
              {l.to !== l.from && <> – {fmt(l.to)}</>} <span className="tp-leave__pend">Pending</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
