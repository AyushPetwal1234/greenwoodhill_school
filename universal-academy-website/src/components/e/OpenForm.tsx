"use client";

import clsx from "clsx";
import { useForms } from "@/components/shared/forms/FormsProvider";
import type { FormKind } from "@/components/shared/forms/config";

/** A button that opens one of the school's form modals. */
export default function OpenForm({ kind, preset, className, children }: { kind: FormKind; preset?: Record<string, unknown>; className?: string; children: React.ReactNode }) {
  const forms = useForms();
  return (
    <button type="button" className={clsx("e-btn", className)} aria-haspopup="dialog" onClick={() => forms.open(kind, preset)}>
      {children}
    </button>
  );
}
