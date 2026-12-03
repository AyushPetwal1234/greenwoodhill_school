"use client";

import { useActionState } from "react";
import { sendQuery, subscribe, type FormState } from "@/app/alumni/actions";
import { BATCHES } from "@/content/alumni";
import Icon from "./icons";
import { FormNote, SelectField, TextArea, TextField } from "./fields";

export function SubscribeForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribe, undefined);
  return (
    <form action={action} className="al-subscribe" noValidate>
      <TextField
        id="sub-email"
        label="Email for the e-bulletin"
        name="email"
        type="email"
        autoComplete="email"
        required
        placeholder="you@example.com"
        defaultValue={state?.values?.email}
        error={state?.errors?.email}
        key={state?.ok ? "done" : "form"}
      />
      <button className="al-btn al-btn--gold" disabled={pending}>
        {pending ? "Subscribing…" : "Subscribe"}
      </button>
      <FormNote state={state} />
    </form>
  );
}

const TOPICS = ["Update my details", "Reunion or event", "Mentoring or a talk", "Transcript or certificate", "Something else"];

export function QueryForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(sendQuery, undefined);
  const v = state?.ok ? {} : (state?.values ?? {});
  const e = state?.errors ?? {};
  return (
    <form action={action} className="al-form al-glass" noValidate key={state?.ok ? `ok-${state.message}` : "q"}>
      <div className="al-form__row">
        <TextField id="q-name" label="Your name" name="name" required autoComplete="name" defaultValue={v.name} error={e.name} />
        <TextField id="q-email" label="Email" name="email" type="email" required autoComplete="email" defaultValue={v.email} error={e.email} />
      </div>
      <div className="al-form__row">
        <SelectField id="q-batch" label="Batch" name="batch" options={[...BATCHES].reverse().map(String)} placeholder="Choose year" defaultValue={v.batch} error={e.batch} />
        <SelectField id="q-topic" label="Topic" name="topic" required options={TOPICS} placeholder="Choose a topic" defaultValue={v.topic} error={e.topic} />
      </div>
      <TextArea id="q-message" label="Message" name="message" required rows={4} defaultValue={v.message} error={e.message} />
      <div className="al-form__foot">
        <button className="al-btn al-btn--gold" disabled={pending}>
          <Icon name="mail" size={18} /> {pending ? "Sending…" : "Send to the alumni office"}
        </button>
        <FormNote state={state} />
      </div>
    </form>
  );
}
