"use client";

import { AgeFinder } from "@/components/r2";
import { useForms } from "@/components/shared/forms/FormsProvider";

/** The enquiry form lists Playgroup, Nursery, Kindergarten, then Class I – XII: map any older early-years names onto those. */
const FORM_CLASS: Record<string, string> = { LKG: "Kindergarten", UKG: "Kindergarten", KG: "Kindergarten", "Pre-Nursery": "Playgroup", "Play group": "Playgroup" };
const formClass = (c?: string) => (c ? (FORM_CLASS[c] ?? c) : c);

/** The class finder; "Start enquiry" opens the admission form in a modal with the class and date of birth filled in. */
export default function ClassFinder({ compact }: { compact?: boolean }) {
  const forms = useForms();
  return <AgeFinder compact={compact} onEnquire={(p) => forms.open("admission", { grade: formClass(p.childClass), dob: p.dob })} />;
}
