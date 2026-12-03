"use client";

import clsx from "clsx";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLenis } from "@/components/shared/SmoothScroll";
import { FORMS, validateField, type Field, type FormKind } from "./config";

const EASE = [0.16, 1, 0.3, 1] as const;
const noop = () => () => {};
type Values = Record<string, unknown>;

function loadDraft(kind: FormKind): Values | null {
  try {
    const raw = localStorage.getItem(`ua-form-draft-${kind}`);
    return raw ? (JSON.parse(raw) as Values) : null;
  } catch {
    return null;
  }
}

export default function FormModal({ theme, kind, preset, onClose }: { theme: string; kind: FormKind | null; preset?: Values; onClose: () => void }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const lenis = useLenis();
  const reduce = useReducedMotion();
  const def = kind ? FORMS[kind] : null;
  const uid = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [restored] = useState(() => (kind && typeof window !== "undefined" ? loadDraft(kind) : null));
  const [values, setValues] = useState<Values>(() => ({ ...(restored ?? {}), ...(preset ?? {}) }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [result, setResult] = useState<{ ref: string; at: string } | null>(null);
  const [serverMsg, setServerMsg] = useState("");

  // lock scroll, Escape to close, restore focus
  useEffect(() => {
    if (!kind) return;
    lenis?.stop();
    const prev = document.activeElement as HTMLElement | null;
    document.documentElement.style.overflow = "hidden";
    const t = window.setTimeout(() => panel.current?.querySelector<HTMLElement>("input, select, textarea, button[data-chip]")?.focus(), 380);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panel.current) {
        const els = [...panel.current.querySelectorAll<HTMLElement>("button, input, select, textarea, a[href]")].filter((el) => !el.hasAttribute("disabled"));
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      lenis?.start();
      prev?.focus?.();
    };
  }, [kind, lenis, onClose]);

  // autosave draft
  useEffect(() => {
    if (!kind || status === "done") return;
    try {
      const { cv, ...rest } = values;
      void cv;
      localStorage.setItem(`ua-form-draft-${kind}`, JSON.stringify(rest));
    } catch {
      /* private mode: drafts just aren't kept */
    }
  }, [values, kind, status]);

  if (!mounted || !def) return null;
  const steps = def.steps;
  const cur = steps[step];
  const last = step === steps.length - 1;

  const set = (name: string, v: unknown) => {
    setValues((s) => ({ ...s, [name]: v }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
  };

  const check = (fields: Field[]) => {
    const errs: Record<string, string> = {};
    fields.forEach((f) => {
      const e = validateField(f, values[f.name]);
      if (e) errs[f.name] = e;
    });
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = panel.current?.querySelector<HTMLElement>(`[name="${Object.keys(errs)[0]}"], [data-field="${Object.keys(errs)[0]}"] button`);
      first?.focus();
      return false;
    }
    return true;
  };

  const next = async () => {
    if (!check(cur.fields)) return;
    if (!last) {
      setDir(1);
      setStep((s) => s + 1);
      return;
    }
    setStatus("sending");
    setServerMsg("");
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: def.id, data: values, direction: theme.toUpperCase() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatus("error");
        setServerMsg(json.error ?? "Something went wrong. Please try again.");
        if (json.errors) setErrors(json.errors);
        return;
      }
      setResult({ ref: json.ref, at: json.at });
      setStatus("done");
      try {
        localStorage.removeItem(`ua-form-draft-${def.id}`);
      } catch {
        /* ignore */
      }
    } catch {
      setStatus("error");
      setServerMsg("Couldn't reach the school's inbox. Check your connection and try again; your answers are kept.");
    }
  };

  const back = () => {
    setDir(-1);
    setStep((s) => Math.max(0, s - 1));
  };

  const host = document.querySelector(`.dir-${theme}`) ?? document.body;
  const progress = status === "done" ? 1 : (step + (status === "sending" ? 1 : 0)) / steps.length;

  return createPortal(
    <AnimatePresence>
      {kind && (
        <motion.div className="uaf" data-theme={theme} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
          <button type="button" className="uaf__scrim" aria-label="Close form" onClick={onClose} tabIndex={-1} />
          <motion.div
            ref={panel}
            className="uaf__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${uid}-t`}
            initial={reduce ? { opacity: 0 } : { y: 60, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
            data-lenis-prevent
          >
            <div className="uaf__side" aria-hidden={status === "done"}>
              <p className="uaf__eyebrow">{def.eyebrow}</p>
              <h2 id={`${uid}-t`} className="uaf__title">
                {def.title}
              </h2>
              <p className="uaf__intro">{def.intro}</p>
              <ol className="uaf__steps">
                {steps.map((s, i) => (
                  <li key={s.title} className={clsx(i === step && status !== "done" && "is-on", (i < step || status === "done") && "is-done")}>
                    <span className="uaf__stepn">{i < step || status === "done" ? "✓" : i + 1}</span>
                    {s.title}
                  </li>
                ))}
              </ol>
              <p className="uaf__safe">Saved to the school&apos;s inbox. Your draft is kept on this device until you send it.</p>
            </div>

            <div className="uaf__main">
              <div className="uaf__bar" aria-hidden>
                <motion.span animate={{ scaleX: progress }} transition={{ duration: 0.8, ease: EASE }} />
              </div>
              <button type="button" className="uaf__close" onClick={onClose} aria-label="Close">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>

              <AnimatePresence mode="wait" custom={dir} initial={false}>
                {status === "done" && result ? (
                  <motion.div key="done" className="uaf__done" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
                    <svg className="uaf__tick" viewBox="0 0 64 64" aria-hidden>
                      <motion.circle cx="32" cy="32" r="29" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: EASE }} />
                      <motion.path d="M20 33l8 8 16-17" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.5, ease: EASE }} />
                    </svg>
                    <h3 className="uaf__done-t">Thank you{typeof values.parentName === "string" && values.parentName ? `, ${values.parentName.split(" ")[0]}` : typeof values.name === "string" && values.name ? `, ${values.name.split(" ")[0]}` : ""}.</h3>
                    <p className="uaf__done-p">
                      Saved to the school&apos;s inbox. Your reference is <b className="uaf__ref">{result.ref}</b>.
                    </p>
                    <p className="uaf__next-h">What happens next</p>
                    <ol className="uaf__next">
                      {def.next.map((n, i) => (
                        <motion.li key={n} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 + i * 0.12, duration: 0.6, ease: EASE }}>
                          <span>{String(i + 1).padStart(2, "0")}</span>
                          {n}
                        </motion.li>
                      ))}
                    </ol>
                    <div className="uaf__actions">
                      <button type="button" className="uaf__btn uaf__btn--primary" onClick={onClose}>
                        Done
                      </button>
                      <a className="uaf__link" href="/submissions" target="_blank" rel="noreferrer">
                        Open the demo inbox ↗
                      </a>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key={step}
                    custom={dir}
                    className="uaf__form"
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      void next();
                    }}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 40 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -40 }}
                    transition={{ duration: 0.45, ease: EASE }}
                  >
                    <p className="uaf__count">
                      Step {step + 1} of {steps.length}
                      {restored && step === 0 && <span className="uaf__restored"> · Draft restored</span>}
                    </p>
                    <h3 className="uaf__step-t">{cur.title}</h3>
                    {cur.blurb && <p className="uaf__blurb">{cur.blurb}</p>}
                    {def.sampleNote && step === 0 && <p className="uaf__sample">{def.sampleNote}</p>}

                    <div className="uaf__grid">
                      {cur.fields.map((f) => (
                        <FieldView key={f.name} f={f} id={`${uid}-${f.name}`} value={values[f.name]} error={errors[f.name]} onChange={(v) => set(f.name, v)} />
                      ))}
                    </div>

                    {status === "error" && serverMsg && (
                      <p className="uaf__err" role="alert">
                        {serverMsg}
                      </p>
                    )}

                    <div className="uaf__actions">
                      {step > 0 && (
                        <button type="button" className="uaf__btn uaf__btn--ghost" onClick={back}>
                          ← Back
                        </button>
                      )}
                      <button type="submit" className="uaf__btn uaf__btn--primary" disabled={status === "sending"}>
                        {status === "sending" ? "Saving…" : last ? def.submit : "Continue"}
                        <span aria-hidden> →</span>
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    host,
  );
}

function FieldView({ f, id, value, error, onChange }: { f: Field; id: string; value: unknown; error?: string; onChange: (v: unknown) => void }) {
  const describedBy = error ? `${id}-e` : f.hint ? `${id}-h` : undefined;
  const common = { id, name: f.name, "aria-invalid": !!error || undefined, "aria-describedby": describedBy, "aria-required": f.required || undefined };
  let control: React.ReactNode;

  if (f.type === "chips") {
    const multi = f.name !== "relation" && f.name !== "slot" && f.name !== "post" && f.name !== "topic";
    const arr = Array.isArray(value) ? (value as string[]) : typeof value === "string" ? [value] : [];
    control = (
      <div
        className={clsx("uaf__chips", !multi && f.options!.length <= 4 && "is-seg")}
        style={!multi ? ({ "--n": f.options!.length } as React.CSSProperties) : undefined}
        role={multi ? "group" : "radiogroup"}
        aria-labelledby={`${id}-l`}
        data-field={f.name}
      >
        {f.options!.map((o) => {
          const on = arr.includes(o);
          return (
            <button
              key={o}
              type="button"
              data-chip
              role={multi ? undefined : "radio"}
              aria-pressed={multi ? on : undefined}
              aria-checked={multi ? undefined : on}
              className={clsx("uaf__chip", on && "is-on")}
              onClick={() => onChange(multi ? (on ? arr.filter((x) => x !== o) : [...arr, o]) : o)}
            >
              {o}
            </button>
          );
        })}
      </div>
    );
  } else if (f.type === "toggle") {
    const on = value === true;
    control = (
      <button type="button" role="switch" aria-checked={on} className={clsx("uaf__toggle", on && "is-on")} onClick={() => onChange(!on)} {...common}>
        <span className="uaf__knob" />
        <span className="uaf__toggle-l">{on ? "Yes, list me" : "Not now"}</span>
      </button>
    );
  } else if (f.type === "select") {
    control = (
      <select {...common} className="uaf__input" value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>
          Select…
        </option>
        {f.options!.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  } else if (f.type === "textarea") {
    control = <textarea {...common} className="uaf__input uaf__input--area" rows={4} placeholder={f.placeholder} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)} />;
  } else if (f.type === "file") {
    const name = typeof value === "string" ? value : "";
    control = (
      <label className={clsx("uaf__file", name && "is-on")}>
        <input {...common} type="file" accept=".pdf,.doc,.docx" onChange={(e) => onChange(e.target.files?.[0]?.name ?? "")} />
        <span>{name || "Choose a file or drop it here"}</span>
      </label>
    );
  } else {
    control = (
      <input
        {...common}
        className="uaf__input"
        type={f.type}
        inputMode={f.type === "tel" ? "tel" : f.type === "number" ? "numeric" : undefined}
        autoComplete={f.type === "email" ? "email" : f.type === "tel" ? "tel" : f.name.toLowerCase().includes("name") ? "name" : undefined}
        placeholder={f.placeholder}
        min={f.type === "date" && f.future ? new Date().toISOString().slice(0, 10) : f.min}
        max={f.max}
        value={typeof value === "string" || typeof value === "number" ? String(value) : ""}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  return (
    <div className={clsx("uaf__field", f.half && "is-half", error && "has-err")}>
      <label id={`${id}-l`} htmlFor={f.type === "chips" ? undefined : id} className="uaf__label">
        {f.label}
        {f.required && <span aria-hidden> *</span>}
      </label>
      {control}
      {error ? (
        <p id={`${id}-e`} className="uaf__ferr" role="alert">
          {error}
        </p>
      ) : (
        f.hint && (
          <p id={`${id}-h`} className="uaf__hint">
            {f.hint}
          </p>
        )
      )}
    </div>
  );
}
