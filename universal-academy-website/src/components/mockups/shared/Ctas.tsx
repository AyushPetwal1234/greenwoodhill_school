"use client";

import { useForms } from "@/components/shared/forms/FormsProvider";
import { school } from "@/content/school";

/** Apply (for the session admissions are open for) and Book a visit. `tone` picks the button pair for a dark or a light ground. */
export default function Ctas({ tone, className }: { tone: "dark" | "light"; className?: string }) {
  const forms = useForms();
  return (
    <div className={`mk-ctas ${className ?? ""}`}>
      <button type="button" className="e-btn e-btn--orange" onClick={() => forms.open("admission")}>
        Apply {school.admissionsOpen}
      </button>
      <button type="button" className={tone === "dark" ? "e-btn e-btn--glass" : "e-btn e-btn--ghost"} onClick={() => forms.open("visit")}>
        Book a visit
      </button>
    </div>
  );
}
