"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import type { Theme } from "@/components/student/themes";

type Values = { staffId: string; password: string; remember: boolean };
type Field = "staffId" | "password";
type Errors = Partial<Record<Field, string>>;

function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.staffId.trim()) e.staffId = "Enter the staff ID on your ID card, like GHS0412.";
  else if (!/^[A-Za-z0-9-]{3,20}$/.test(v.staffId.trim())) e.staffId = "Staff IDs use letters and numbers only.";
  if (!v.password) e.password = "Enter your password.";
  else if (v.password.length < 6) e.password = "Passwords are at least 6 characters.";
  return e;
}

/** Staff sign-in, styled by the student portal's sign-in classes (sp-*). */
export default function TeacherSignIn({ theme, sample, phone, email, signedOut }: { theme: Theme; sample: { staffId: string; password: string }; phone: string; email: string; signedOut: boolean }) {
  const router = useRouter();
  const uid = useId();
  const [v, setV] = useState<Values>({ staffId: "", password: "", remember: false });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "ok">("idle");
  const [message, setMessage] = useState(signedOut ? "You have signed out." : "");
  const [show, setShow] = useState(false);
  const [pending, startTransition] = useTransition();
  const idRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);
  const focusField = (k: Field) => (k === "staffId" ? idRef : pwRef).current?.focus();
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
    const first = (["staffId", "password"] as Field[]).find((k) => e[k]);
    if (first) {
      setStatus("error");
      setMessage(`Please check ${Object.keys(e).length === 1 ? "the highlighted field" : "the highlighted fields"}.`);
      focusField(first);
      return;
    }
    setStatus("loading");
    setMessage("Signing you in…");
    try {
      const res = await fetch("/api/teacher/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(values) });
      const data = (await res.json().catch(() => ({}))) as { error?: string; errors?: Errors };
      if (!res.ok) {
        setStatus("error");
        if (data.errors) setErrors(data.errors);
        setMessage(data.error ?? "Something went wrong. Please try again.");
        if (res.status === 401) {
          setV((cur) => ({ ...cur, password: "" }));
          window.requestAnimationFrame(() => focusField("password"));
        }
        return;
      }
      setStatus("ok");
      setMessage("Signed in. Opening your day…");
      startTransition(() => (window.location.search ? router.replace(window.location.pathname) : router.refresh()));
    } catch {
      setStatus("error");
      setMessage("Couldn't reach the server. Check your connection and try again.");
    }
  }

  function fillSample() {
    const next = { ...v, staffId: sample.staffId, password: sample.password };
    setV(next);
    setErrors({});
    window.setTimeout(() => submit(next), 260);
  }

  const fid = (k: string) => `${uid}-${k}`;
  const described = (k: Field, hint?: boolean) => (errors[k] ? fid(`${k}-err`) : hint ? fid(`${k}-hint`) : undefined);
  const err = (k: Field) =>
    errors[k] && (
      <p id={fid(`${k}-err`)} className="sp-field__err">
        <span aria-hidden>!</span> {errors[k]}
      </p>
    );

  return (
    <div className="sp-signin" data-status={status}>
      <div className="sp-signin__head">
        <p className="sp-kicker">{theme === "c" ? "Sign in" : "Staff sign-in"}</p>
        <h2 className="sp-signin__title">{theme === "b" ? "Welcome back!" : "Welcome back"}</h2>
        <p className="sp-signin__sub">Teachers and staff sign in with the staff ID on their ID card.</p>
      </div>

      <button type="button" className="sp-btn sp-btn--demo" onClick={fillSample} disabled={busy}>
        <span className="sp-btn__in">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
            <path d="M4 19V8l8-4 8 4v11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M9 19v-5h6v5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          </svg>
          Use sample teacher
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
        <div className={clsx("sp-field", errors.staffId && "is-invalid")}>
          <label htmlFor={fid("staffId")} className="sp-field__label">
            Staff ID
          </label>
          <input
            ref={idRef}
            id={fid("staffId")}
            name="staffId"
            className="sp-input"
            autoComplete="username"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="e.g. GHS0123"
            value={v.staffId}
            onChange={(e) => set("staffId", e.target.value)}
            aria-invalid={!!errors.staffId}
            aria-describedby={described("staffId")}
            disabled={busy}
          />
          {err("staffId")}
        </div>
        <div className={clsx("sp-field", errors.password && "is-invalid")}>
          <label htmlFor={fid("password")} className="sp-field__label">
            Password
          </label>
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
          </div>
          {err("password")}
        </div>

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
              {status === "error" && (
                <span aria-hidden className="sp-status__i">
                  !
                </span>
              )}
              {message}
            </>
          )}
        </div>

        <button type="submit" className="sp-btn sp-btn--primary sp-btn--block" disabled={busy} aria-busy={busy}>
          <span className="sp-btn__in">
            {busy ? (
              <>
                <span className="sp-spin" aria-hidden /> {status === "ok" || pending ? "Opening your day…" : "Signing in…"}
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
