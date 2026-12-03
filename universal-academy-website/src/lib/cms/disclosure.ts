/** Mandatory public disclosure: the static rows plus the school's edits, documents and confirmations. */
import { disclosure, disclosureMeta, type DisclosureRow, type DisclosureSection } from "@/content/r2/disclosure";
import type { DisclosureOverride } from "./types";
import { docUrl, getDoc, listDocs } from "./documents";
import { nowIso, read, update } from "./store";
import { Invalid, bool, text } from "./validate";

export const listDisclosureOverrides = () => read("disclosure", () => ({}) as Record<string, DisclosureOverride>);

const rowIds = new Set(disclosure.flatMap((s) => s.rows.map((r) => r.id)));
const seedRow = (id: string) => disclosure.flatMap((s) => s.rows).find((r) => r.id === id);

/** Does this row expect an uploaded document? Result rows share one file, so they are excluded. */
export const needsDoc = (r: DisclosureRow) => !!r.sourceFile && !r.id.startsWith("c5-");

export type LiveRow = DisclosureRow & { needsDoc: boolean; docId: string; docTitle: string; confirmed: boolean; edited: boolean; updatedAt: string; complete: boolean; seedValue: string };
export type LiveSection = Omit<DisclosureSection, "rows"> & { rows: LiveRow[] };

export function applyOverrides(ov: Record<string, DisclosureOverride>, docs: { id: string; title: string; visible: boolean; filename: string; href?: string; ver: string }[]): LiveSection[] {
  return disclosure.map((s) => ({
    ...s,
    rows: s.rows.map((r) => {
      const o = ov[r.id];
      const doc = o?.docId ? docs.find((d) => d.id === o.docId) : undefined;
      const value = o && o.value !== undefined ? o.value : r.value;
      const status = o ? (o.confirmed ? "real" : "to-confirm") : r.status;
      const nd = needsDoc(r);
      const file = doc && doc.visible ? docUrl(doc) : null;
      const complete = (!!value || !!file) && status === "real" && (!nd || !!file || !!(o && o.value !== undefined && o.value !== r.value));
      return { ...r, value, status, file, needsDoc: nd, docId: o?.docId ?? "", docTitle: doc?.title ?? "", confirmed: status === "real", edited: !!o, updatedAt: o?.updatedAt ?? "", complete, seedValue: r.value };
    }),
  }));
}

export async function liveDisclosure() {
  const [ov, docs] = await Promise.all([listDisclosureOverrides(), listDocs()]);
  return applyOverrides(ov, docs);
}

const LONG = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export async function publicDisclosure() {
  const [ov, docs] = await Promise.all([listDisclosureOverrides(), listDocs()]);
  const stamps = Object.values(ov).map((o) => o.updatedAt).sort();
  const last = stamps.length ? new Date(new Date(stamps[stamps.length - 1]).getTime() + 5.5 * 3600e3).toISOString().slice(0, 10) : "";
  const sections: DisclosureSection[] = applyOverrides(ov, docs).map((s) => ({ id: s.id, title: s.title, rows: s.rows.map((r) => ({ id: r.id, label: r.label, value: r.value, status: r.status, file: r.file, sourceFile: r.sourceFile })) }));
  return {
    sections,
    meta: { ...disclosureMeta, lastUpdated: last ? { value: LONG(last), status: "real" as const, note: "Updated by the school office." } : disclosureMeta.lastUpdated },
  };
}

export function completeness(sections: LiveSection[]) {
  const rows = sections.flatMap((s) => s.rows);
  const done = rows.filter((r) => r.complete).length;
  return { total: rows.length, done, pct: Math.round((done / rows.length) * 100), missing: rows.filter((r) => !r.complete), missingDoc: rows.filter((r) => r.needsDoc && !r.file) };
}

export async function saveRow(id: string, b: Record<string, unknown>, by: string) {
  if (!rowIds.has(id)) throw new Invalid("Unknown disclosure row");
  const base = seedRow(id)!;
  const value = text(b.value, "Value", { max: 600, multiline: true });
  if (/^https?:\/\//i.test(base.value) && value && !/^https?:\/\/\S+$/i.test(value)) throw new Invalid("Enter a full web link starting with https://", "value");
  let docId = "";
  if (typeof b.docId === "string" && b.docId) {
    const d = await getDoc(b.docId);
    if (!d) throw new Invalid("That document no longer exists", "docId");
    docId = d.id;
  }
  const o: DisclosureOverride = { value, docId, confirmed: bool(b.confirmed), updatedAt: nowIso(), by };
  await update("disclosure", () => ({}) as Record<string, DisclosureOverride>, (cur) => ({ ...cur, [id]: o }));
  return o;
}

export async function resetRow(id: string) {
  if (!rowIds.has(id)) throw new Invalid("Unknown disclosure row");
  await update("disclosure", () => ({}) as Record<string, DisclosureOverride>, (cur) => {
    const { [id]: _drop, ...rest } = cur;
    void _drop;
    return rest;
  });
}
