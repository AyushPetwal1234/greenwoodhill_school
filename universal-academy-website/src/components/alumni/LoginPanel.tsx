"use client";

import { useActionState, useRef, useState } from "react";
import clsx from "clsx";
import { join, signIn, type FormState } from "@/app/alumni/actions";
import { BATCHES, CITIES, INDUSTRIES } from "@/content/alumni";
import { prefersReducedMotion } from "@/lib/gsap";
import Icon from "./icons";
import { FormNote, SelectField, TextField } from "./fields";

type Tab = "signin" | "join";

export default function LoginPanel({ initialTab, demo, next, notice }: { initialTab: Tab; demo: { email: string; password: string }; next?: string; notice?: string }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  return (
    <div className="al-login al-glass">
      <div className="al-tabs" role="tablist" aria-label="Sign in or join">
        {(
          [
            ["signin", "Sign in"],
            ["join", "Join the network"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            id={`tab-${k}`}
            aria-selected={tab === k}
            aria-controls={`panel-${k}`}
            tabIndex={tab === k ? 0 : -1}
            className={clsx("al-tabs__btn", tab === k && "is-on")}
            onClick={() => setTab(k)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                const nk: Tab = tab === "signin" ? "join" : "signin";
                setTab(nk);
                document.getElementById(`tab-${nk}`)?.focus();
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div id="panel-signin" role="tabpanel" aria-labelledby="tab-signin" hidden={tab !== "signin"}>
        <SignInForm demo={demo} next={next} notice={notice} />
      </div>
      <div id="panel-join" role="tabpanel" aria-labelledby="tab-join" hidden={tab !== "join"}>
        <JoinForm />
      </div>
    </div>
  );
}

function SignInForm({ demo, next, notice }: { demo: { email: string; password: string }; next?: string; notice?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, undefined);
  const form = useRef<HTMLFormElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const pass = useRef<HTMLInputElement>(null);
  const [typing, setTyping] = useState(false);

  async function fillDemo() {
    const f = form.current;
    const e = email.current;
    const p = pass.current;
    if (!f || !e || !p || typing) return;
    setTyping(true);
    const quick = prefersReducedMotion();
    const type = async (el: HTMLInputElement, text: string) => {
      el.value = "";
      for (let i = 1; i <= text.length; i++) {
        el.value = text.slice(0, i);
        if (!quick) await new Promise((r) => setTimeout(r, 18));
      }
    };
    await type(e, demo.email);
    await type(p, demo.password);
    setTyping(false);
    f.requestSubmit();
  }

  return (
    <form ref={form} action={action} className="al-form" noValidate>
      <div className="al-login__intro">
        <h2 className="al-h3">Welcome back</h2>
        <p className="al-dim">Sign in with the email you registered with.</p>
      </div>
      {notice && !state && (
        <p className="al-formnote is-ok" role="status">
          {notice}
        </p>
      )}
      <button type="button" className="al-demo-btn" onClick={fillDemo} disabled={pending || typing}>
        <span className="al-demo-btn__spark" aria-hidden>
          <Icon name="sparkle" size={18} />
        </span>
        <span>
          <b>{pending ? "Signing in…" : typing ? "Filling in the demo account…" : "Use demo account"}</b>
          <small>Signs in as Aarav Sharma, Class of 2016 (fictional)</small>
        </span>
      </button>
      <div className="al-or" aria-hidden>
        <span>or sign in yourself</span>
      </div>
      <input type="hidden" name="next" value={next ?? ""} />
      <TextField ref={email} label="Email" name="email" type="email" autoComplete="username" required defaultValue={state?.values?.email} error={state?.errors?.email} />
      <TextField ref={pass} label="Password" name="password" type="password" autoComplete="current-password" required error={state?.errors?.password} />
      <FormNote state={state?.ok ? state : state?.message ? state : undefined} />
      <button className="al-btn al-btn--gold al-btn--block" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"} <Icon name="arrow" size={18} />
      </button>
      <p className="al-note">Forgot your password? In the real portal you reset it by email. In this demo, use the demo account.</p>
    </form>
  );
}

function JoinForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(join, undefined);
  const v = state?.values ?? {};
  const e = state?.errors ?? {};
  return (
    <form action={action} className="al-form" noValidate>
      <div className="al-login__intro">
        <h2 className="al-h3">Join the alumni network</h2>
        <p className="al-dim">Two minutes. You choose what the directory shows.</p>
      </div>
      <TextField id="j-name" label="Full name" name="name" required autoComplete="name" defaultValue={v.name} error={e.name} />
      <div className="al-form__row">
        <SelectField id="j-batch" label="Batch (year you passed out)" name="batch" required options={[...BATCHES].reverse().map(String)} placeholder="Choose year" defaultValue={v.batch} error={e.batch} />
        <TextField id="j-phone" label="Mobile number" name="phone" type="tel" autoComplete="tel" inputMode="tel" defaultValue={v.phone} error={e.phone} />
      </div>
      <div className="al-form__row">
        <TextField id="j-email" label="Email" name="email" type="email" required autoComplete="email" defaultValue={v.email} error={e.email} />
        <TextField id="j-password" label="Password" name="password" type="password" required autoComplete="new-password" minLength={8} error={e.password} hint="8 characters or more" />
      </div>
      <div className="al-form__row">
        <TextField id="j-profession" label="Profession" name="profession" required placeholder="e.g. Software engineer, Student" defaultValue={v.profession} error={e.profession} />
        <TextField id="j-organisation" label="Organisation or college" name="organisation" defaultValue={v.organisation} error={e.organisation} />
      </div>
      <div className="al-form__row">
        <SelectField id="j-industry" label="Industry" name="industry" required options={[...INDUSTRIES]} placeholder="Choose industry" defaultValue={v.industry} error={e.industry} />
        <SelectField id="j-city" label="Location" name="city" required options={CITIES.map((c) => ({ value: c.id, label: c.country === "India" ? c.name : `${c.name}, ${c.country}` }))} placeholder="Choose city" defaultValue={v.city} error={e.city} />
      </div>
      <div className={clsx("al-check", e.consent && "is-error")}>
        <input type="checkbox" id="j-consent" name="consent" aria-describedby={e.consent ? "j-consent-err" : undefined} aria-invalid={e.consent ? true : undefined} />
        <label htmlFor="j-consent">I studied at Greenwood Hills School, Dehradun and agree to be listed for my batch.</label>
        {e.consent && (
          <p id="j-consent-err" className="al-field__err" role="alert">
            {e.consent}
          </p>
        )}
      </div>
      <FormNote state={state} />
      <button className="al-btn al-btn--gold al-btn--block" disabled={pending}>
        {pending ? "Creating your account…" : "Create account"} <Icon name="arrow" size={18} />
      </button>
      <p className="al-note">
        <Icon name="lock" size={14} /> Demo: new accounts are approved instantly. In the real portal the school checks your batch before your account opens.
      </p>
    </form>
  );
}
