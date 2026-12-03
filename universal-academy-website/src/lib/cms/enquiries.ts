/** Form submissions (the existing inbox) plus a status and notes for each, kept separately so /submissions still works. */
import { getJson } from "@/lib/demo-store";
import { FORMS, type FormKind } from "@/components/shared/forms/config";
import type { EnquiryMeta } from "./types";
import { nowIso, read, update } from "./store";
import { Invalid, oneOf, text, csvCell } from "./validate";

export type Submission = { ref: string; kind: FormKind; at: string; data: Record<string, unknown> };
export type Enquiry = Submission & { meta: EnquiryMeta; name: string; phone: string; kindLabel: string };

const metaSeed = () => ({}) as Record<string, EnquiryMeta>;
export const ENQUIRY_STATUS = ["new", "contacted", "closed"] as const;
/** The five kinds the school cares about; career and alumni forms stay in /submissions. */
export const ENQUIRY_KINDS: FormKind[] = ["admission", "visit", "sports", "transport", "defence"] as FormKind[];

export async function listEnquiries(): Promise<Enquiry[]> {
  const [raw, meta] = await Promise.all([getJson<Submission[]>("submissions.json"), read("enquiries", metaSeed)]);
  return (Array.isArray(raw) ? raw : []).filter((s) => ENQUIRY_KINDS.includes(s.kind)).map((s) => {
    const d = s.data;
    const name = String(d.parentName ?? d.name ?? d.childName ?? "");
    return { ...s, meta: meta[s.ref] ?? { status: "new", notes: "", updatedAt: "", by: "" }, name, phone: String(d.phone ?? ""), kindLabel: FORMS[s.kind]?.eyebrow ?? s.kind };
  });
}

export async function saveEnquiry(ref: string, b: Record<string, unknown>, by: string) {
  // School prefix, form, date stamp, counter. Any 2–3 letter prefix, so references saved before the rebrand still work.
  if (!/^[A-Z]{2,3}-[A-Z]{3}-\d{6}-\d{3}$/.test(ref)) throw new Invalid("Bad reference");
  const all = await listEnquiries();
  if (!all.some((e) => e.ref === ref)) throw new Invalid("Enquiry not found");
  const m: EnquiryMeta = { status: oneOf(b.status, ENQUIRY_STATUS, "status"), notes: text(b.notes, "Notes", { max: 1000, multiline: true }), updatedAt: nowIso(), by };
  await update("enquiries", metaSeed, (cur) => ({ ...cur, [ref]: m }));
  return m;
}

export async function enquiriesCsv() {
  const all = await listEnquiries();
  const keys = [...new Set(all.flatMap((e) => Object.keys(e.data).filter((k) => !k.startsWith("_"))))];
  const head = ["Reference", "Type", "Received", "Status", "Notes", ...keys];
  const rows = all.map((e) => [e.ref, e.kindLabel, e.at, e.meta.status, e.meta.notes, ...keys.map((k) => e.data[k])].map(csvCell).join(","));
  return [head.map(csvCell).join(","), ...rows].join("\r\n");
}
