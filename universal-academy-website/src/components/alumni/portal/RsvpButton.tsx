"use client";

import { useState, useTransition } from "react";
import clsx from "clsx";
import { toggleRsvp } from "@/app/alumni/actions";
import Icon from "../icons";

/** Online RSVP. The seat count updates from the server's answer; the write persists in data/alumni.json. */
export default function RsvpButton({ eventId, going: initial, taken: initialTaken, capacity, title }: { eventId: string; going: boolean; taken: number; capacity: number; title: string }) {
  const [going, setGoing] = useState(initial);
  const [taken, setTaken] = useState(initialTaken);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const pct = Math.round((taken / capacity) * 100);
  const full = taken >= capacity && !going;

  return (
    <div className="al-rsvp">
      <div className="al-seats" role="img" aria-label={`${taken} of ${capacity} seats taken`}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <p className="al-mono al-dim al-rsvp__count">
        <b>{capacity - taken}</b> of {capacity} seats left
      </p>
      <button
        type="button"
        className={clsx("al-btn al-btn--sm", going ? "al-btn--going" : "al-btn--gold")}
        aria-pressed={going}
        disabled={pending || full}
        onClick={() =>
          start(async () => {
            const r = await toggleRsvp(eventId);
            if (r.error) {
              setMsg(r.error);
              return;
            }
            setGoing(r.going);
            setTaken(r.taken);
            setMsg(r.going ? `You’re going to ${title}. A calendar invite would be emailed in the real portal.` : `RSVP cancelled for ${title}.`);
          })
        }
      >
        {going ? <Icon name="check" size={16} /> : null}
        {pending ? "Saving…" : full ? "Event full" : going ? "Going · tap to cancel" : "RSVP"}
      </button>
      <p className="al-rsvp__msg" role="status" aria-live="polite">
        {msg}
      </p>
    </div>
  );
}
