"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

/** JSON call to the admin API. Throws an Error with a readable message. */
export async function api<T = Record<string, unknown>>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, { method, headers: body !== undefined ? { "Content-Type": "application/json" } : undefined, body: body !== undefined ? JSON.stringify(body) : undefined, credentials: "same-origin" });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (res.status === 401) {
    window.location.replace(`${window.location.origin}/admin/login`);
    throw new Error(data.error ?? "Signed out");
  }
  if (!res.ok) throw new Error(data.error ?? "Something went wrong");
  return data;
}

/* ------------------------------ toasts ------------------------------ */
type Toast = { id: number; text: string; kind: "ok" | "err" };
const ToastCtx = createContext<(text: string, kind?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((text: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setList((l) => [...l.slice(-3), { id, text, kind }]);
    window.setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), kind === "err" ? 6000 : 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="adm-toasts" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className="adm-toast" data-kind={t.kind}>
            <span aria-hidden>{t.kind === "ok" ? "✓" : "!"}</span>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/** Run a save: shows a toast, refreshes server data. Returns true when it worked. */
export function useAction() {
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async (fn: () => Promise<unknown>, ok: string) => {
      setBusy(true);
      try {
        await fn();
        toast(ok);
        router.refresh();
        return true;
      } catch (e) {
        toast(e instanceof Error ? e.message : "Something went wrong", "err");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [toast, router],
  );
  return { run, busy };
}

/* ------------------------------- modal ------------------------------ */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="adm-modal" data-wide={wide ? "" : undefined} aria-labelledby={id} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {open && (
        <div className="adm-modal__in">
          <header>
            <h2 id={id}>{title}</h2>
            <button type="button" className="adm-iconbtn" onClick={onClose} aria-label="Close">
              ×
            </button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function Confirm({ open, title, text, action, danger, onCancel, onConfirm }: { open: boolean; title: string; text: ReactNode; action: string; danger?: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <div className="adm-modal__body">
        <p>{text}</p>
      </div>
      <footer className="adm-modal__foot">
        <button type="button" className="adm-btn adm-btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className={`adm-btn ${danger ? "adm-btn--danger" : "adm-btn--primary"}`} onClick={onConfirm} autoFocus>
          {action}
        </button>
      </footer>
    </Modal>
  );
}

/* ------------------------------- bits ------------------------------- */
export function Field({ label, hint, children, error }: { label: string; hint?: string; children: ReactNode; error?: string }) {
  return (
    <label className="adm-field">
      <span className="adm-field__l">{label}</span>
      {children}
      {hint && <small>{hint}</small>}
      {error && <em role="alert">{error}</em>}
    </label>
  );
}

export function Pill({ tone = "grey", children }: { tone?: "green" | "orange" | "grey" | "red" | "blue"; children: ReactNode }) {
  return <span className={`adm-pill adm-pill--${tone}`}>{children}</span>;
}

export function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="adm-empty">
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden>
        <rect x="7" y="9" width="30" height="26" rx="6" stroke="currentColor" strokeWidth="1.6" />
        <path d="M14 18h16M14 24h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

export function Search({ value, onChange, label = "Search" }: { value: string; onChange: (v: string) => void; label?: string }) {
  return (
    <div className="adm-search">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label} />
    </div>
  );
}

export { fmtDay, fmtStamp, fmtSize } from "@/lib/cms/format";
