"use client";

import { useActionState } from "react";
import { updateProfile, type FormState } from "@/app/alumni/actions";
import { CITIES, INDUSTRIES, MENTOR_TOPICS, type Alumnus } from "@/content/alumni";
import Icon from "../icons";
import { Chips, FormNote, SelectField, TextArea, TextField, Toggle } from "../fields";

export default function ProfileForm({ me }: { me: Alumnus }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, undefined);
  const e = state?.errors ?? {};
  // After a failed save keep what was typed; after a successful one the server data is the truth.
  const v = !state?.ok && state?.values ? state.values : (me as unknown as Record<string, string>);

  return (
    <form action={action} className="al-form al-profileform" noValidate>
      <section className="al-panel al-glass" aria-labelledby="pf-you">
        <h2 id="pf-you" className="al-h3">
          You today
        </h2>
        <div className="al-form__row">
          <TextField label="Full name" name="name" required autoComplete="name" defaultValue={v.name} error={e.name} />
          <TextField label="Batch" name="batch_ro" defaultValue={`Class of ${me.batch}`} readOnly hint="Batches are confirmed by the school. Write to the alumni office to change yours." />
        </div>
        <div className="al-form__row">
          <TextField label="Profession" name="profession" required defaultValue={v.profession} error={e.profession} />
          <TextField label="Job title or course" name="title" defaultValue={v.title} error={e.title} />
        </div>
        <div className="al-form__row">
          <TextField label="Organisation or college" name="organisation" defaultValue={v.organisation} error={e.organisation} />
          <SelectField label="Industry" name="industry" required options={[...INDUSTRIES]} defaultValue={v.industry} error={e.industry} />
        </div>
        <SelectField label="Location" name="city" required options={CITIES.map((c) => ({ value: c.id, label: c.country === "India" ? c.name : `${c.name}, ${c.country}` }))} defaultValue={v.city} error={e.city} />
        <TextArea label="Short bio" name="bio" rows={4} maxLength={600} defaultValue={v.bio} error={e.bio} hint="Two or three lines: what you do now and what you remember about school." />
      </section>

      <section className="al-panel al-glass" aria-labelledby="pf-contact">
        <h2 id="pf-contact" className="al-h3">
          Contact
        </h2>
        <div className="al-form__row">
          <TextField label="Email" name="email" type="email" required autoComplete="email" defaultValue={v.email} error={e.email} />
          <TextField label="Mobile number" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} error={e.phone} />
        </div>
        <TextField label="LinkedIn" name="linkedin" type="url" placeholder="https://linkedin.com/in/…" defaultValue={v.linkedin} error={e.linkedin} />
      </section>

      <section className="al-panel al-glass" aria-labelledby="pf-privacy">
        <h2 id="pf-privacy" className="al-h3">
          <Icon name="lock" size={18} /> Privacy
        </h2>
        <p className="al-dim">You decide what other alumni see. The school always sees your full record.</p>
        <div className="al-toggles">
          <Toggle name="listed" label="List me in the alumni directory" hint="Off: only the school and your batch reps can find you." defaultChecked={me.privacy.listed} />
          <Toggle name="showEmail" label="Show my email to signed-in alumni" defaultChecked={me.privacy.showEmail} />
          <Toggle name="showPhone" label="Show my mobile number to signed-in alumni" defaultChecked={me.privacy.showPhone} />
          <Toggle name="showCity" label="Show my city (and on the alumni map)" defaultChecked={me.privacy.showCity} />
        </div>
      </section>

      <section className="al-panel al-glass" aria-labelledby="pf-help">
        <h2 id="pf-help" className="al-h3">
          Giving back
        </h2>
        <Toggle name="mentor" label="I’m open to mentoring students" hint="Students in Classes XI and XII can send you questions through the school." defaultChecked={me.mentor} />
        <Chips name="mentorTopics" legend="Topics I can help with" options={MENTOR_TOPICS} defaultValue={me.mentorTopics} />
      </section>

      <div className="al-savebar al-glass">
        <FormNote state={state} />
        <button className="al-btn al-btn--gold" disabled={pending}>
          <Icon name="check" size={18} /> {pending ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
