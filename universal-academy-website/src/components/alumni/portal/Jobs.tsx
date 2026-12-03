"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { postJob, type FormState } from "@/app/alumni/actions";
import { INDUSTRIES, type Alumnus, type Job } from "@/content/alumni";
import { spanStyle } from "@/lib/alumni/util";
import Icon from "../icons";
import { FormNote, SelectField, TextArea, TextField } from "../fields";
import { JobCard } from "./ui";

const TYPES = ["All", "Full-time", "Internship", "Part-time"] as const;

export default function Jobs({ jobs, posters }: { jobs: Job[]; posters: Record<string, Alumnus> }) {
  const [type, setType] = useState<(typeof TYPES)[number]>("All");
  const [remote, setRemote] = useState(false);
  const [open, setOpen] = useState(false);
  const showAll = useCallback(() => setType("All"), []);
  const list = jobs.filter((j) => (type === "All" || j.type === type) && (!remote || j.remote));
  const count = (t: (typeof TYPES)[number]) => jobs.filter((j) => t === "All" || j.type === t).length;

  return (
    <>
      <div className="al-jobbar">
        <div className="al-seg" role="group" aria-label="Filter by type">
          {TYPES.map((t) => (
            <button key={t} type="button" aria-pressed={type === t} className={clsx(type === t && "is-on")} onClick={() => setType(t)}>
              {t} <span className="al-dim">{count(t)}</span>
            </button>
          ))}
        </div>
        <label className="al-chip al-chip--solo">
          <input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} />
          <span>Remote-friendly</span>
        </label>
        <button type="button" className="al-btn al-btn--gold al-btn--sm" aria-expanded={open} aria-controls="post-job" onClick={() => setOpen((o) => !o)}>
          <Icon name={open ? "close" : "plus"} size={16} /> {open ? "Close" : "Post an opportunity"}
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {list.length} opportunities shown
      </p>

      {open && <PostJob onDone={showAll} />}

      <div className="al-gridwrap">
        <div className="al-grid">
          {list.map((j, i) => (
            <JobCard key={j.id} j={j} poster={posters[j.postedBy]} style={spanStyle(i, list.length, [1, 2, 3, 3])} />
          ))}
        </div>
      </div>
      {list.length === 0 && <p className="al-empty al-glass">Nothing here yet. Post the first one!</p>}
    </>
  );
}

function PostJob({ onDone }: { onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(postJob, undefined);
  const v = state?.ok ? {} : (state?.values ?? {});
  const e = state?.errors ?? {};
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLInputElement>("input")?.focus();
  }, []);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  return (
    <form ref={ref} id="post-job" action={action} className="al-form al-panel al-glass al-postjob" noValidate key={state?.ok ? state.message : "form"}>
      <h2 className="al-h3">Post an opportunity</h2>
      <p className="al-dim">Jobs and internships for fellow alumni and senior students. Posts appear immediately in the demo; the real portal has the alumni office approve them first.</p>
      <div className="al-form__row">
        <TextField label="Role" name="title" required placeholder="e.g. Summer research intern" defaultValue={v.title} error={e.title} />
        <TextField label="Organisation" name="company" required defaultValue={v.company} error={e.company} />
      </div>
      <div className="al-form__row al-form__row--3">
        <SelectField label="Type" name="type" required options={["Full-time", "Internship", "Part-time"]} placeholder="Choose" defaultValue={v.type} error={e.type} />
        <TextField label="Location" name="location" required placeholder="City or Remote" defaultValue={v.location} error={e.location} />
        <SelectField label="Industry" name="industry" required options={[...INDUSTRIES].filter((i) => i !== "Student")} placeholder="Choose" defaultValue={v.industry} error={e.industry} />
      </div>
      <div className="al-form__row">
        <TextField label="Apply by" name="deadline" type="date" defaultValue={v.deadline} error={e.deadline} />
        <TextField label="How to apply" name="apply" required placeholder="Email or https:// link" defaultValue={v.apply} error={e.apply} />
      </div>
      <TextArea label="Description" name="description" required rows={3} defaultValue={v.description} error={e.description} />
      <div className="al-check">
        <input type="checkbox" id="f-remote" name="remote" />
        <label htmlFor="f-remote">Remote-friendly</label>
      </div>
      <div className="al-form__foot">
        <button className="al-btn al-btn--gold" disabled={pending}>
          {pending ? "Posting…" : "Post opportunity"}
        </button>
        <FormNote state={state} />
      </div>
    </form>
  );
}
