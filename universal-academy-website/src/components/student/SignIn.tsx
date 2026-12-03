"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import type { Theme } from "./themes";

type Values = { schoolCode: string; admissionNo: string; password: string; remember: boolean };
type Field = "schoolCode" | "admissionNo" | "password";
type Errors = Partial<Record<Field, string>>;

function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.schoolCode.trim()) e.schoolCode = "Enter your school code. It is GHS for Greenwood Hills School.";
  else if (!/^[A-Za-z0-9-]{2,12}$/.test(v.schoolCode.trim())) e.schoolCode = "Use letters and numbers only, like GHS.";
  if (!v.admissionNo.trim()) e.admissionNo = "Enter the admission number from your ID card.";
  else if (!/^[A-Za-z0-9/-]{3,20}$/.test(v.admissionNo.trim())) e.admissionNo = "Admission numbers use letters, numbers, / or - only.";
  if (!v.password) e.password = "Enter your password.";
  else if (v.password.length < 6) e.password = "Passwords are at least 6 characters.";
  return e;
}

const ORDER: Field[] = ["schoolCode", "admissionNo", "password"];

export default function SignIn({
  theme,
  demo,
  phone,
  email,
  signedOut,
}: {
  theme: Theme;
  demo: { schoolCode: string; admissionNo: string; password: string };
  phone: string;
  email: string;
  signedOut: boolean;
}) {
  const router = useRouter();
  const uid = useId();
  const [v, setV] = useState<Values>({ schoolCode: "GHS", admissionNo: "", password: "", remember: false });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "ok">("idle");
  const [message, setMessage] = useState(signedOut ? "You have signed out." : "");
  const [show, setShow] = useState(false);
  const [pending, startTransition] = useTransition();
  const schoolRef = useRef<HTMLInputElement>(null);
  const admRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);
  const focusField = (k: Field) => ({ schoolCode: schoolRef, admissionNo: admRef, password: pwRef })[k].current?.focus();
  const busy = status === "loading" || status === "ok" || pending;

  const set = <K extends keyof Values>(k: K, val: Values[K]) => {
    const next = { ...v, [k]: val };
    setV(next);
    if (touched) setErrors(validate(next));
  };

  async function submit(values: Values) {
    setTouched(true);
    const e = validate(values);
    setErrors(e);
    const first = ORDER.find((k) => e[k]);
    if (first) {
      setStatus("error");
      setMessage(`Please check ${Object.keys(e).length === 1 ? "the highlighted field" : "the highlighted fields"}.`);
      focusField(first);
      return;
    }
    setStatus("loading");
    setMessage("Signing you in…");
    try {
      const res = await fetch("/api/student/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; errors?: Errors };
      if (!res.ok) {
        setStatus("error");
        if (data.errors) setErrors(data.errors);
        setMessage(data.error ?? "Something went wrong. Please try again.");
        if (res.status === 401) {
          setV((cur) => ({ ...cur, password: "" }));
          // Wait a frame so the field is enabled again before focusing it.
          window.requestAnimationFrame(() => focusField("password"));
        }
        return;
      }
      setStatus("ok");
      setMessage("Signed in. Opening your dashboard…");
      // Drop "?signedout=1" if present; either way the server page re-renders with the new cookie.
      startTransition(() => (window.location.search ? router.replace(window.location.pathname) : router.refresh()));
    } catch {
      setStatus("error");
      setMessage("Couldn't reach the server. Check your connection and try again.");
    }
  }

  function fillDemo() {
    const next = { ...v, schoolCode: demo.schoolCode, admissionNo: demo.admissionNo, password: demo.password };
    setV(next);
    setErrors({});
    // A short beat so the filled-in fields are visible before the request goes out.
    window.setTimeout(() => submit(next), 260);
  }

  const fid = (k: string) => `${uid}-${k}`;
  const field = (k: Field, label: string, input: React.ReactNode, hint?: string) => (
    <div className={clsx("sp-field", errors[k] && "is-invalid")}>
      <label htmlFor={fid(k)} className="sp-field__label">
        {label}
      </label>
      {input}
      {hint && !errors[k] && (
        <p id={fid(`${k}-hint`)} className="sp-field__hint">
          {hint}
        </p>
      )}
      {errors[k] && (
        <p id={fid(`${k}-err`)} className="sp-field__err">
          <span aria-hidden>!</span> {errors[k]}
        </p>
      )}
    </div>
  );
  const described = (k: Field, hint?: boolean) => (errors[k] ? fid(`${k}-err`) : hint ? fid(`${k}-hint`) : undefined);

  return (
    <div className="sp-signin" data-status={status}>
      <div className="sp-signin__head">
        <p className="sp-kicker">{theme === "c" ? "Sign in" : "Sign in to the portal"}</p>
        <h2 className="sp-signin__title">{theme === "b" ? "Welcome back!" : "Welcome back"}</h2>
        <p className="sp-signin__sub">Students and parents use the same login: the student&rsquo;s admission number and password.</p>
      </div>

      <button type="button" className="sp-btn sp-btn--demo" onClick={fillDemo} disabled={busy}>
        <span className="sp-btn__in">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
            <circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Use demo student
        </span>
      </button>
      <p className="sp-or">
        <span>or sign in with your details</span>
      </p>

      <form
        className="sp-form"
        noValidate
        aria-describedby={fid("status")}
        onSubmit={(e) => {
          e.preventDefault();
          submit(v);
        }}
      >
        <div className="sp-form__row">
          {field(
            "schoolCode",
            "School code",
            <input
              ref={schoolRef}
              id={fid("schoolCode")}
              name="schoolCode"
              className="sp-input"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={v.schoolCode}
              onChange={(e) => set("schoolCode", e.target.value)}
              aria-invalid={!!errors.schoolCode}
              aria-describedby={described("schoolCode")}
              disabled={busy}
            />,
          )}
          {field(
            "admissionNo",
            "Admission number",
            <input
              ref={admRef}
              id={fid("admissionNo")}
              name="admissionNo"
              className="sp-input"
              autoComplete="username"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. 2019-0457"
              value={v.admissionNo}
              onChange={(e) => set("admissionNo", e.target.value)}
              aria-invalid={!!errors.admissionNo}
              aria-describedby={described("admissionNo")}
              disabled={busy}
            />,
          )}
        </div>
        {field(
          "password",
          "Password",
          <div className="sp-pw">
            <input
              ref={pwRef}
              id={fid("password")}
              name="password"
              type={show ? "text" : "password"}
              className="sp-input"
              autoComplete="current-password"
              value={v.password}
              onChange={(e) => set("password", e.target.value)}
              aria-invalid={!!errors.password}
              aria-describedby={described("password")}
              disabled={busy}
            />
            <button type="button" className="sp-pw__toggle" onClick={() => setShow((s) => !s)} aria-pressed={show} disabled={busy}>
              {show ? "Hide" : "Show"}
              <span className="sp-sr"> password</span>
            </button>
          </div>,
        )}

        <div className="sp-form__meta">
          <label className="sp-check">
            <input type="checkbox" checked={v.remember} onChange={(e) => set("remember", e.target.checked)} disabled={busy} />
            <span className="sp-check__box" aria-hidden />
            Remember me on this device
          </label>
        </div>

        <div id={fid("status")} className={clsx("sp-status", status === "error" && "is-error", status === "ok" && "is-ok")} role="status" aria-live="polite">
          {message && (
            <>
              {status === "error" && <span aria-hidden className="sp-status__i">!</span>}
              {message}
            </>
          )}
        </div>

        <button type="submit" className="sp-btn sp-btn--primary sp-btn--block" disabled={busy} aria-busy={busy}>
          <span className="sp-btn__in">
            {busy ? (
              <>
                <span className="sp-spin" aria-hidden /> {status === "ok" || pending ? "Opening dashboard…" : "Signing in…"}
              </>
            ) : (
              "Sign in"
            )}
          </span>
        </button>
      </form>

      <div className="sp-help">
        <p>
          <strong>Forgot password?</strong> Contact the school office on <a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a> or{" "}
          <a href={`mailto:${email}`}>{email}</a>.
        </p>
      </div>
    </div>
  );
}
