"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { FormKind } from "./config";
import "./forms.css";

// The modal (and the animation library it uses) is fetched after the page is idle, not with the first scripts.
const loadModal = () => import("./FormModal");
const FormModal = dynamic(loadModal, { ssr: false });

type Ctx = { open: (kind: FormKind, preset?: Record<string, unknown>) => void };
const FormsContext = createContext<Ctx>({ open: () => {} });

/**
 * Open any of the school's forms from anywhere inside a direction:
 *   const forms = useForms();  <button onClick={() => forms.open("admission")}>Apply</button>
 * Kinds: admission · visit · dayboarding · career · alumni · contact.
 * `preset` pre-fills fields, e.g. forms.open("career", { post: ["TGT English"] }).
 */
export function useForms() {
  return useContext(FormsContext);
}

export default function FormsProvider({ theme, children }: { theme: "a" | "b" | "c"; children: ReactNode }) {
  const [state, setState] = useState<{ kind: FormKind; preset?: Record<string, unknown>; n: number } | null>(null);
  const open = useCallback((kind: FormKind, preset?: Record<string, unknown>) => setState((s) => ({ kind, preset, n: (s?.n ?? 0) + 1 })), []);
  const close = useCallback(() => setState(null), []);
  const value = useMemo(() => ({ open }), [open]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadModal(), 4000);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <FormsContext.Provider value={value}>
      {children}
      {state ? <FormModal key={`${state.kind}-${state.n}`} theme={theme} kind={state.kind} preset={state.preset} onClose={close} /> : null}
    </FormsContext.Provider>
  );
}

/** Convenience button for server components: <FormButton kind="visit" className="…">Book a visit</FormButton>. */
export function FormButton({ kind, preset, className, children, ariaLabel }: { kind: FormKind; preset?: Record<string, unknown>; className?: string; children: ReactNode; ariaLabel?: string }) {
  const { open } = useForms();
  return (
    <button type="button" className={className} aria-label={ariaLabel} aria-haspopup="dialog" onClick={() => open(kind, preset)}>
      {children}
    </button>
  );
}
