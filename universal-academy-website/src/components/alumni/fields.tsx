import clsx from "clsx";
import type { InputHTMLAttributes, ReactNode, Ref, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

/** Labelled form controls with inline errors wired through aria-describedby / aria-invalid. */
type Base = { label: string; name: string; error?: string; hint?: string; className?: string; id?: string };

function Wrap({ id, label, error, hint, className, children, optional }: { id: string; label: string; error?: string; hint?: string; className?: string; children: ReactNode; optional?: boolean }) {
  return (
    <div className={clsx("al-field", error && "is-error", className)}>
      <label htmlFor={id} className="al-field__label">
        {label}
        {optional && <span className="al-field__opt">optional</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="al-field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="al-field__err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id: string, error?: string, hint?: string) => (error ? `${id}-err` : hint ? `${id}-hint` : undefined);

export function TextField({ label, name, error, hint, className, id, ...rest }: Base & InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  const fid = id ?? `f-${name}`;
  return (
    <Wrap id={fid} label={label} error={error} hint={hint} className={className} optional={!rest.required && !rest.readOnly && rest.type !== "password"}>
      <input id={fid} name={name} className="al-input" aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, error, hint)} {...rest} />
    </Wrap>
  );
}

export function SelectField({ label, name, error, hint, className, id, options, placeholder, ...rest }: Base & SelectHTMLAttributes<HTMLSelectElement> & { options: (string | { value: string; label: string })[]; placeholder?: string }) {
  const fid = id ?? `f-${name}`;
  return (
    <Wrap id={fid} label={label} error={error} hint={hint} className={className} optional={!rest.required}>
      <select id={fid} name={name} className="al-input al-select" aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, error, hint)} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          return (
            <option key={v} value={v}>
              {typeof o === "string" ? o : o.label}
            </option>
          );
        })}
      </select>
    </Wrap>
  );
}

export function TextArea({ label, name, error, hint, className, id, ...rest }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const fid = id ?? `f-${name}`;
  return (
    <Wrap id={fid} label={label} error={error} hint={hint} className={className} optional={!rest.required}>
      <textarea id={fid} name={name} className="al-input al-textarea" aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, error, hint)} {...rest} />
    </Wrap>
  );
}

export function Toggle({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked?: boolean }) {
  const id = `t-${name}`;
  return (
    <div className="al-toggle">
      <input type="checkbox" role="switch" id={id} name={name} defaultChecked={defaultChecked} aria-describedby={hint ? `${id}-hint` : undefined} />
      <label htmlFor={id}>
        <span className="al-toggle__track" aria-hidden>
          <span className="al-toggle__thumb" />
        </span>
        <span className="al-toggle__text">
          {label}
          {hint && (
            <span id={`${id}-hint`} className="al-toggle__hint">
              {hint}
            </span>
          )}
        </span>
      </label>
    </div>
  );
}

export function Chips({ name, legend, options, defaultValue = [], error }: { name: string; legend: string; options: readonly string[]; defaultValue?: string[]; error?: string }) {
  return (
    <fieldset className={clsx("al-chips", error && "is-error")} aria-describedby={error ? `c-${name}-err` : undefined}>
      <legend className="al-field__label">{legend}</legend>
      <div className="al-chips__row">
        {options.map((o) => (
          <label key={o} className="al-chip">
            <input type="checkbox" name={name} value={o} defaultChecked={defaultValue.includes(o)} />
            <span>{o}</span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`c-${name}-err`} className="al-field__err" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function FormNote({ state }: { state?: { ok?: boolean; message?: string } }) {
  return (
    <p className={clsx("al-formnote", state?.ok && "is-ok", state && !state.ok && state.message && "is-err")} role="status" aria-live="polite">
      {state?.message ?? ""}
    </p>
  );
}
