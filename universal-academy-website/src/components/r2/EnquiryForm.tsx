"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { usePathname } from "next/navigation";
import { CLASSES, FORMS, validateField, type Field, type FormKind } from "@/components/shared/forms/config";
import { conceptFromPath } from "@/lib/concept";
import { phoneDisplay, telHref } from "@/content/r2/contact";
import { Arrow, Check } from "./icons";
import "./r2.css";

type Kind = Extract<FormKind, "admission" | "visit" | "sports" | "transport" | "defence">;
type Val = string | string[];
type Values = Record<string, Val>;
export type EnquiryPrefill = Partial<{ childClass: string; dob: string; area: string; sport: string }>;

/** What each of the three steps asks, per kind. Names are the field names in the shared form definitions. */
type StepPlan = { title: string; hint: string; fields: string[] };

/** Boards a family moving to Dehradun may come from (the "defence" kind is the moving-families form). */
const BOARDS = ["ICSE / ISC", "CBSE", "State board", "Other"];
const monthOptions = () => {
  const out: string[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = 0; i < 12; i++) {
    out.push(d.toLocaleString("en-IN", { month: "long", year: "numeric" }));
    d.setMonth(d.getMonth() + 1);
  }
  return out;
};

const PLANS: Record<Kind, StepPlan[]> = {
  admission: [
    { title: "Hello! Who are we speaking to?", hint: "So the admissions office knows who to call.", fields: ["parentName", "relation", "phone"] },
    { title: "Tell us about your child", hint: "Name, class and date of birth.", fields: ["childName", "grade", "dob"] },
    { title: "Last step", hint: "Where should we send the details?", fields: ["email", "message"] },
  ],
  visit: [
    { title: "Hello! Who is coming?", hint: "We will confirm your slot by phone or WhatsApp.", fields: ["parentName", "phone", "visitors"] },
    { title: "Which class are you looking at?", hint: "Optional. It helps us pick the right person to meet you.", fields: ["grade"] },
    { title: "When would you like to come?", hint: "Pick a day and time. The office confirms your slot.", fields: ["date", "slot", "email"] },
  ],
  sports: [
    { title: "Hello! Who are we speaking to?", hint: "So the sports department can call you.", fields: ["parentName", "relation", "phone"] },
    { title: "Tell us about your child", hint: "Name and class.", fields: ["childName", "grade"] },
    { title: "Which sport?", hint: "Pick one. You can ask about more on the call.", fields: ["sport", "experience", "email"] },
  ],
  transport: [
    { title: "Hello! Who are we speaking to?", hint: "The school office replies by phone.", fields: ["parentName", "relation", "phone"] },
    { title: "Which class is your child in?", hint: "Optional, but it helps with timings.", fields: ["grade"] },
    { title: "Where should the bus stop?", hint: "Your locality or a landmark nearby.", fields: ["locality", "route", "email"] },
  ],
  defence: [
    { title: "Hello! Who are we speaking to?", hint: "The admissions office will call you back.", fields: ["parentName", "relation", "phone"] },
    { title: "Tell us about your child", hint: "Name and the class needed.", fields: ["childName", "grade"] },
    { title: "About the move", hint: "All optional, except your email.", fields: ["fromBoard", "fromCity", "arrival", "email"] },
  ],
};

/** Fields that are not in the shared definitions but that the plan above needs. Sent only through existing fields. */
const EXTRA: Record<string, Field> = {
  fromBoard: { name: "fromBoard", label: "Current board", type: "chips", options: BOARDS },
  fromCity: { name: "fromCity", label: "Moving from (optional)", type: "text", placeholder: "e.g. Delhi" },
};

const LABELS: Record<string, string> = {
  parentName: "Your name",
  phone: "Mobile number",
  childName: "Child's name",
  grade: "Class",
  email: "Email",
  locality: "Area or stop",
  arrival: "Arriving in Dehradun",
  slot: "Preferred time",
  date: "Preferred day",
  visitors: "How many people?",
};

/** Short step names for the inline stepper. */
const SHORTS: Record<Kind, [string, string, string]> = {
  admission: ["You", "Your child", "Contact"],
  visit: ["You", "Class", "When"],
  sports: ["You", "Your child", "Sport"],
  transport: ["You", "Class", "Your stop"],
  defence: ["You", "Your child", "The move"],
};

const digitsOf = (s: string) => s.replace(/\D/g, "");
/** Indian mobile: 10 digits starting 6-9, with an optional 0, 91 or +91 in front. */
const normPhone = (s: string) => {
  let d = digitsOf(s);
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
};

export default function EnquiryForm({ kind, compact, prefill, autoFocus, layout = "stack" }: { kind: Kind; compact?: boolean; prefill?: EnquiryPrefill; autoFocus?: boolean; layout?: "stack" | "inline" }) {
  const def = FORMS[kind];
  const plan = PLANS[kind];
  // The "defence" form now serves families moving to Dehradun (no service-family programme at Greenwood).
  const eyebrow = kind === "defence" ? "Moving to Dehradun" : def.eyebrow;
  const uid = useId();
  const path = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [edits, setEdits] = useState<Values>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [ref, setRef] = useState("");
  const [name, setName] = useState("");

  const fieldMap = useMemo(() => {
    const m: Record<string, Field> = { ...EXTRA };
    for (const s of def.steps) for (const f of s.fields) m[f.name] = f;
    return m;
  }, [def]);

  const prefilled: Values = useMemo(() => {
    const p: Values = {};
    if (prefill?.childClass) p.grade = prefill.childClass;
    if (prefill?.dob) p.dob = prefill.dob;
    if (prefill?.area) p.locality = prefill.area;
    if (prefill?.sport) p.sport = prefill.sport;
    return p;
  }, [prefill?.childClass, prefill?.dob, prefill?.area, prefill?.sport]);

  const get = (n: string): Val => edits[n] ?? prefilled[n] ?? (fieldMap[n]?.type === "chips" ? [] : "");
  const str = (n: string) => {
    const v = get(n);
    return Array.isArray(v) ? v.join(", ") : v;
  };
  const set = (n: string, v: Val) => {
    setEdits((o) => ({ ...o, [n]: v }));
    setErrors((e) => (e[n] ? { ...e, [n]: "" } : e));
  };

  const optionsFor = (n: string): string[] => {
    if (n === "arrival") return monthOptions();
    if (n === "grade") return CLASSES;
    return fieldMap[n]?.options ?? [];
  };

  function check(n: string): string {
    const f = fieldMap[n];
    if (!f) return "";
    const v = get(n);
    if (n === "phone") {
      if (!String(v).trim()) return "Enter your mobile number";
      return /^[6-9]\d{9}$/.test(normPhone(String(v))) ? "" : "Enter a 10-digit mobile number";
    }
    if (n === "email") {
      return validateField({ ...f, required: true }, v) ? "Enter a valid email, we send the details there" : "";
    }
    if (n === "visitors" && !String(v).trim()) return "How many people are coming?";
    if (n === "dob" && String(v)) {
      const t = new Date(String(v));
      if (Number.isNaN(t.getTime()) || t > new Date()) return "Check the date of birth";
    }
    if (n === "fromBoard" || n === "fromCity" || n === "arrival" || n === "message" || n === "experience" || n === "route") return validateField({ ...f, required: false }, v) ?? "";
    const err = validateField(f, v);
    if (err === "Required") return n === "relation" ? "Choose one" : "Please fill this in";
    return err ?? "";
  }

  const stepErrors = (i: number) => {
    const errs: Record<string, string> = {};
    for (const n of plan[i].fields) {
      const e = check(n);
      if (e) errs[n] = e;
    }
    return errs;
  };

  function next() {
    const errs = stepErrors(step);
    setErrors(errs);
    if (Object.keys(errs).length) {
      root.current?.querySelector<HTMLElement>(`[data-field="${Object.keys(errs)[0]}"] input, [data-field="${Object.keys(errs)[0]}"] select, [data-field="${Object.keys(errs)[0]}"] textarea, [data-field="${Object.keys(errs)[0]}"] button`)?.focus();
      return;
    }
    setDir(1);
    setStep((s) => Math.min(2, s + 1));
  }
  function back() {
    setDir(-1);
    setErrors({});
    setStep((s) => Math.max(0, s - 1));
  }

  // Move focus to the first field when the step changes (not on first paint, unless asked).
  const lastStep = useRef(0);
  const focused = useRef(false);
  useEffect(() => {
    if (lastStep.current === step && !(autoFocus && !focused.current)) return;
    lastStep.current = step;
    focused.current = true;
    const t = window.setTimeout(() => root.current?.querySelector<HTMLElement>(".r2-ef-step input:not([type=hidden]), .r2-ef-step select, .r2-ef-step textarea")?.focus({ preventScroll: !autoFocus && step === 0 }), 60);
    return () => window.clearTimeout(t);
  }, [step, autoFocus]);

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    const errs = stepErrors(2);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    // Build the payload from the shared form definition's own field names only.
    const data: Record<string, string | string[]> = {};
    const all = [...plan.flatMap((p) => p.fields), ...def.steps.flatMap((s) => s.fields.filter((f) => f.required).map((f) => f.name))];
    for (const n of new Set(all)) {
      if (!def.steps.some((s) => s.fields.some((f) => f.name === n))) continue;
      const v = get(n);
      if (Array.isArray(v) ? v.length : String(v).trim() !== "") data[n] = Array.isArray(v) ? v : String(v).trim();
    }
    data.phone = `+91${normPhone(str("phone"))}`;
    if (kind === "defence") {
      // The shared definition has no board/city field, so they travel with the school field the office reads.
      const bits = [str("fromBoard") && `Board: ${str("fromBoard")}`, str("fromCity") && `Moving from: ${str("fromCity")}`].filter(Boolean);
      if (bits.length) data.currentSchool = bits.join(" · ");
    }
    setState("sending");
    try {
      const r = await fetch("/api/forms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, data, direction: conceptFromPath(path ?? "") ?? "" }) });
      const j = (await r.json()) as { ok?: boolean; ref?: string; errors?: Record<string, string> };
      if (!r.ok || !j.ok) {
        if (j.errors) {
          setErrors(j.errors);
          const bad = plan.findIndex((p) => p.fields.some((n) => j.errors?.[n]));
          if (bad >= 0) setStep(bad);
        }
        setState("error");
        return;
      }
      setName(str("parentName").split(" ")[0]);
      setRef(j.ref ?? "");
      setState("done");
    } catch {
      setState("error");
    }
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Enter") return;
    const t = e.target as HTMLElement;
    if (t.tagName === "TEXTAREA" || t.tagName === "BUTTON") return;
    e.preventDefault();
    if (step < 2) next();
    else void submit();
  };

  const inline = layout === "inline";
  const wrap = `r2 r2-ef${compact ? " r2-ef--compact" : ""}${inline ? " r2-ef--inline" : ""}`;

  if (state === "done")
    return (
      <div className={`${wrap} r2-mod`} data-r2="EnquiryForm" role="status">
        <div className="r2-ef-done">
          <svg className="r2-ef-tick" viewBox="0 0 52 52" aria-hidden>
            <circle cx="26" cy="26" r="24" />
            <path d="m15 27 8 8 15-17" />
          </svg>
          <div className="r2-ef-done-main">
            <h3 className="r2-h3">{name ? `Thank you, ${name}.` : "Thank you."}</h3>
            <p className="r2-muted r2-ef-next">What happens next: {def.next[0].replace(/\.$/, "")}. {def.next[1] ? `${def.next[1].replace(/\.$/, "")}.` : ""}</p>
            <p className="r2-muted r2-ef-save">Keep this number handy. In a hurry? <a href={telHref}>Call {phoneDisplay}</a>.</p>
          </div>
          <div className="r2-ef-done-ref">
            <p className="r2-ef-refl">Your reference number</p>
            <p className="r2-ef-ref" aria-label={`Reference number ${ref}`}>{ref || "Saved"}</p>
          </div>
        </div>
      </div>
    );

  const input = (n: string) => {
    const f = fieldMap[n];
    const id = `${uid}-${n}`;
    const val = get(n);
    const err = errors[n];
    const common = { id, "aria-invalid": err ? true : undefined, "aria-describedby": err ? `${id}-e` : undefined } as const;
    const label = f.type === "chips" || f.type === "toggle" ? f.label : (LABELS[n] ?? f.label);
    let control;
    if (n === "relation" || f.type === "chips") {
      const multi = false;
      const cur = Array.isArray(val) ? val : [];
      control = (
        <div className="r2-chips" role="group" aria-labelledby={`${id}-l`}>
          {(f.options ?? []).map((o) => {
            const on = cur.includes(o);
            return (
              <button key={o} type="button" className="r2-pill" aria-pressed={on} onClick={() => set(n, on ? (multi ? cur.filter((x) => x !== o) : []) : [o])}>
                {on && <Check size={14} />}
                {o}
              </button>
            );
          })}
        </div>
      );
    } else if (f.type === "select" || n === "grade" || n === "arrival") {
      control = (
        <select {...common} value={String(val)} onChange={(e) => set(n, e.target.value)}>
          <option value="">{n === "grade" && !f.required ? "Not sure yet" : "Choose"}</option>
          {optionsFor(n).map((o) => <option key={o}>{o}</option>)}
        </select>
      );
    } else if (f.type === "textarea") {
      control = <textarea {...common} rows={inline ? 1 : 3} placeholder={f.placeholder} value={String(val)} onChange={(e) => set(n, e.target.value)} />;
    } else if (n === "visitors") {
      const cur = Math.min(6, Math.max(1, Number(val) || 0));
      control = (
        <div className="r2-stepper" role="group" aria-labelledby={`${id}-l`}>
          <button type="button" aria-label="One fewer" onClick={() => set(n, String(Math.max(1, cur - 1)))} disabled={cur <= 1}>−</button>
          <output id={id} aria-live="polite">{val ? cur : "–"}</output>
          <button type="button" aria-label="One more" onClick={() => set(n, String(Math.min(6, (Number(val) ? cur : 0) + 1)))} disabled={cur >= 6}>+</button>
        </div>
      );
    } else if (n === "phone") {
      control = (
        <div className="r2-phone">
          <span aria-hidden>+91</span>
          <input {...common} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" maxLength={14} value={String(val)} onChange={(e) => set(n, e.target.value)} />
        </div>
      );
    } else {
      const type = f.type === "date" ? "date" : f.type === "email" ? "email" : "text";
      const ac = n === "parentName" ? "name" : n === "email" ? "email" : undefined;
      const today = new Date().toISOString().slice(0, 10);
      control = (
        <input
          {...common}
          type={type}
          autoComplete={ac}
          inputMode={type === "email" ? "email" : undefined}
          placeholder={f.placeholder}
          min={n === "date" ? today : undefined}
          max={n === "dob" ? today : undefined}
          value={String(val)}
          onChange={(e) => set(n, e.target.value)}
        />
      );
    }
    const optional = !f.required && n !== "email";
    return (
      <div key={n} className="r2-field" data-field={n} data-invalid={err ? "" : undefined}>
        <label id={`${id}-l`} htmlFor={id}>
          {label}
          {optional ? <span className="r2-muted"> · optional</span> : null}
        </label>
        {control}
        {err ? <p id={`${id}-e`} className="r2-error" role="alert">{err}</p> : null}
      </div>
    );
  };

  const cur = plan[step];
  return (
    <div className={`${wrap} r2-mod`} data-r2="EnquiryForm" ref={root}>
      {inline ? (
        <div className="r2-ef-head r2-ef-head--inline">
          <ol className="r2-ef-dots" aria-label={`Step ${step + 1} of 3`}>
            {plan.map((_, i) => (
              <li key={i} data-state={i < step ? "done" : i === step ? "now" : "todo"} aria-current={i === step ? "step" : undefined}>
                <span aria-hidden>{i < step ? <Check size={13} /> : i + 1}</span>
                <b>{SHORTS[kind][i]}</b>
              </li>
            ))}
          </ol>
          <p className="r2-eyebrow r2-ef-eyebrow">{eyebrow}</p>
        </div>
      ) : (
        <div className="r2-ef-head">
          <p className="r2-eyebrow">{eyebrow}</p>
          <div className="r2-progress" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of 3`}>
            {[0, 1, 2].map((i) => <i key={i} data-on={i <= step ? "" : undefined} />)}
          </div>
          <p className="r2-ef-count r2-muted">Step {step + 1} of 3</p>
        </div>
      )}
      <form onSubmit={submit} onKeyDown={onKey} noValidate>
        <div className="r2-ef-step" key={step} data-dir={dir}>
          {inline ? <p className="r2-ef-q" aria-live="polite">{cur.title} <span className="r2-muted">{cur.hint}</span></p> : <h3 className="r2-h3" aria-live="polite">{cur.title}</h3>}
          {!inline && <p className="r2-muted r2-ef-hint">{cur.hint}</p>}
          <div className="r2-ef-fields">{cur.fields.map(input)}</div>
        </div>
        {state === "error" && !Object.values(errors).some(Boolean) && <p className="r2-error" role="alert">We could not send that. Please try again, or call {phoneDisplay}.</p>}
        <div className="r2-ef-actions">
          {step > 0 ? <button type="button" className="r2-btn r2-btn--ghost" onClick={back}>Back</button> : <span />}
          {step < 2 ? (
            <button type="button" className="r2-btn" onClick={next}>Continue <Arrow size={18} /></button>
          ) : (
            <button type="submit" className="r2-btn" disabled={state === "sending"}>{state === "sending" ? "Sending…" : def.submit}</button>
          )}
        </div>
        {!inline && <p className="r2-ef-fine r2-muted">We use these details only to reply to you.</p>}
      </form>
    </div>
  );
}
