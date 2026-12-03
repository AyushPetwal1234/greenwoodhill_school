"use client";

import { useActionState, useState, useTransition } from "react";
import clsx from "clsx";
import { offerMentoring, stopMentoring, toggleHelp, type FormState } from "@/app/alumni/actions";
import { MENTOR_FORMATS, MENTOR_TOPICS, type MentorRequest } from "@/content/alumni";
import { fmtDate } from "@/lib/alumni/util";
import Icon from "../icons";
import { Chips, FormNote, TextArea, TextField } from "../fields";

export function OfferForm({ current }: { current: { topics: string[]; formats: string[]; capacity: number; note: string } | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(offerMentoring, undefined);
  const [stopping, start] = useTransition();
  const e = state?.errors ?? {};
  return (
    <form action={action} className="al-form al-panel al-glass" noValidate>
      <h2 className="al-h3">{current ? "Your mentoring offer" : "Offer to mentor"}</h2>
      <p className="al-dim">Choose what you can help with. The school matches requests to you and makes the first introduction; students never see your contact details.</p>
      <Chips name="topics" legend="Topics" options={MENTOR_TOPICS} defaultValue={current?.topics ?? []} error={e.topics} />
      <Chips name="formats" legend="Formats" options={MENTOR_FORMATS} defaultValue={current?.formats ?? ["One-to-one mentoring"]} />
      <TextField label="Students per term" name="capacity" type="number" min={1} max={10} required defaultValue={state?.values?.capacity ?? String(current?.capacity ?? 2)} error={e.capacity} className="al-field--narrow" />
      <TextArea label="A note for the school" name="note" rows={3} defaultValue={state?.values?.note ?? current?.note ?? ""} hint="e.g. Saturdays work best; happy to speak at Career Day." />
      <div className="al-form__foot">
        <button className="al-btn al-btn--gold" disabled={pending}>
          {pending ? "Saving…" : current ? "Update offer" : "Offer to mentor"}
        </button>
        {current && (
          <button type="button" className="al-btn al-btn--ghost" disabled={stopping} onClick={() => start(() => stopMentoring())}>
            {stopping ? "Stopping…" : "Stop mentoring"}
          </button>
        )}
        <FormNote state={state} />
      </div>
    </form>
  );
}

export function RequestCard({ r, helping: initial, count: initialCount }: { r: MentorRequest; helping: boolean; count: number }) {
  const [helping, setHelping] = useState(initial);
  const [count, setCount] = useState(initialCount);
  const [pending, start] = useTransition();
  return (
    <article className="al-req al-glass">
      <p className="al-mono al-dim">
        {r.from} · {fmtDate(r.postedAt, { day: "numeric", month: "short" })}
      </p>
      <h3>{r.topic}</h3>
      <p>{r.detail}</p>
      <ul className="al-req__tags">
        {r.tags.map((t) => (
          <li key={t} className="al-tag">
            {t}
          </li>
        ))}
      </ul>
      <div className="al-req__foot">
        <span className="al-mono al-dim" aria-live="polite">
          {count} {count === 1 ? "alumnus has" : "alumni have"} offered to help
        </span>
        <button
          type="button"
          className={clsx("al-btn al-btn--sm", helping ? "al-btn--going" : "al-btn--ghost")}
          aria-pressed={helping}
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await toggleHelp(r.id);
              setHelping(res.helping);
              setCount(res.count);
            })
          }
        >
          {helping ? <Icon name="check" size={15} /> : <Icon name="hands" size={15} />}
          {pending ? "Saving…" : helping ? "You offered to help" : "I can help"}
        </button>
      </div>
    </article>
  );
}
