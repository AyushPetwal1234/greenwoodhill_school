/**
 * Document library. Metadata is one JSON list; the bytes are stored in <= 1 MB chunks (D1 rows max ~2 MB).
 * Seeded entries point at files that already ship in /public/docs and have no chunks.
 */
import { getBlob, putBlob, deleteEntry } from "@/lib/demo-store";
import { downloads } from "@/content/school";
import { DOC_CATEGORY_IDS, type DocCategory, type DocMeta } from "./types";
import { nowIso, read, uid, update } from "./store";
import { Invalid, oneOf, text, bool } from "./validate";

export const MAX_BYTES = 8 * 1024 * 1024;
export const CHUNK = 1024 * 1024;

export type Kind = { ext: "pdf" | "jpg" | "png" | "xlsx" | "docx"; mime: string; inline: boolean };
const KINDS: Record<Kind["ext"], Kind> = {
  pdf: { ext: "pdf", mime: "application/pdf", inline: true },
  jpg: { ext: "jpg", mime: "image/jpeg", inline: true },
  png: { ext: "png", mime: "image/png", inline: true },
  xlsx: { ext: "xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", inline: false },
  docx: { ext: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", inline: false },
};

const startsWith = (b: Uint8Array, sig: number[]) => sig.every((x, i) => b[i] === x);

/** Decide the file type from its first bytes (and, for Office files, the zip entries). Returns null when not allowed. */
export function sniff(bytes: Uint8Array): Kind | null {
  if (bytes.length < 16) return null;
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return KINDS.pdf; // %PDF-
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return KINDS.jpg;
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return KINDS.png;
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    const b = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (b.includes("[Content_Types].xml") && b.includes("word/")) return KINDS.docx;
    if (b.includes("[Content_Types].xml") && b.includes("xl/")) return KINDS.xlsx;
  }
  return null;
}

export const kindOf = (ext: string): Kind | undefined => (KINDS as Record<string, Kind>)[ext];

/** A filename that is safe in a URL and a header. */
export function safeName(title: string, ext: string) {
  const base = title.normalize("NFKD").replace(/[^\w\s.-]/g, "").trim().replace(/\s+/g, "-").replace(/\.+/g, ".").replace(/^[.-]+|[.-]+$/g, "").slice(0, 60) || "document";
  return `${base}.${ext}`;
}

export const docUrl = (d: Pick<DocMeta, "id" | "filename" | "href" | "ver">) => d.href ?? `/files/${d.id}/${encodeURIComponent(d.filename)}`;

const seed = (): DocMeta[] => {
  const at = "2026-04-01T00:00:00.000Z";
  const mk = (id: string, title: string, category: DocCategory, cls: string, href: string): DocMeta => ({
    id, title, category, cls, visible: true, filename: href.split("/").pop() ?? "file", mime: href.endsWith(".xlsx") ? KINDS.xlsx.mime : KINDS.pdf.mime,
    ext: href.endsWith(".xlsx") ? "xlsx" : "pdf", size: 0, chunks: 0, ver: "s", href, createdAt: at, updatedAt: at, by: "Seed",
  });
  return [
    ...downloads.syllabus.map((d, i) => mk(`syl${i + 1}`, `${d.label} syllabus`, "syllabus", d.label.replace(/ (Science|Commerce|Humanities)$/, ""), d.href)),
    mk("booklist", downloads.ncert.label, "other", "", downloads.ncert.href),
  ];
};

export const listDocs = () => read("documents", seed);
export async function getDoc(id: string) {
  return (await listDocs()).find((d) => d.id === id) ?? null;
}

const chunkKey = (id: string, ver: string, n: number) => `cms/f/${id}/${ver}/${n}`;

async function storeBytes(id: string, ver: string, bytes: Uint8Array) {
  const n = Math.max(1, Math.ceil(bytes.length / CHUNK));
  for (let i = 0; i < n; i++) await putBlob(chunkKey(id, ver, i), bytes.subarray(i * CHUNK, (i + 1) * CHUNK));
  return n;
}
async function dropBytes(d: Pick<DocMeta, "id" | "ver" | "chunks">) {
  for (let i = 0; i < d.chunks; i++) await deleteEntry(chunkKey(d.id, d.ver, i));
}

export async function readBytes(d: DocMeta): Promise<Uint8Array | null> {
  const parts: Uint8Array[] = [];
  let total = 0;
  for (let i = 0; i < d.chunks; i++) {
    const p = await getBlob(chunkKey(d.id, d.ver, i));
    if (!p) return null;
    parts.push(p);
    total += p.length;
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export function validateMeta(input: { title?: unknown; category?: unknown; cls?: unknown; visible?: unknown }) {
  return {
    title: text(input.title, "Title", { min: 1, max: 120 }),
    category: oneOf(input.category, DOC_CATEGORY_IDS, "category"),
    cls: text(input.cls, "Class", { max: 30 }),
    visible: bool(input.visible),
  };
}

/** Checks the bytes and returns the detected type. `claimedExt` is the file's own extension; a mismatch is refused. */
export function checkFile(bytes: Uint8Array, filename: string): Kind {
  if (bytes.length > MAX_BYTES) throw new Invalid("That file is over 8 MB", "file");
  const kind = sniff(bytes);
  if (!kind) throw new Invalid("Only PDF, JPG, PNG, XLSX and DOCX files are accepted, and the file's contents must match", "file");
  const ext = (filename.split(".").pop() ?? "").toLowerCase().replace("jpeg", "jpg");
  if (ext !== kind.ext) throw new Invalid(`The file name ends in .${ext || "?"} but its contents are ${kind.ext.toUpperCase()}`, "file");
  return kind;
}

export async function createDoc(meta: ReturnType<typeof validateMeta>, bytes: Uint8Array, kind: Kind, by: string): Promise<DocMeta> {
  const id = uid("d");
  const ver = uid("v");
  const chunks = await storeBytes(id, ver, bytes);
  const at = nowIso();
  const doc: DocMeta = { id, ...meta, filename: safeName(meta.title, kind.ext), mime: kind.mime, ext: kind.ext, size: bytes.length, chunks, ver, createdAt: at, updatedAt: at, by };
  await update("documents", seed, (all) => [doc, ...all]);
  return doc;
}

export async function patchDoc(id: string, meta: Partial<ReturnType<typeof validateMeta>>): Promise<DocMeta> {
  let out: DocMeta | undefined;
  await update("documents", seed, (all) =>
    all.map((d) => {
      if (d.id !== id) return d;
      const title = meta.title ?? d.title;
      out = { ...d, ...meta, title, filename: d.href ? d.filename : safeName(title, d.ext), updatedAt: nowIso() };
      return out;
    }),
  );
  if (!out) throw new Invalid("Document not found");
  return out;
}

export async function replaceDoc(id: string, bytes: Uint8Array, kind: Kind, by: string): Promise<DocMeta> {
  const cur = await getDoc(id);
  if (!cur) throw new Invalid("Document not found");
  const ver = uid("v");
  const chunks = await storeBytes(id, ver, bytes);
  let out: DocMeta | undefined;
  await update("documents", seed, (all) =>
    all.map((d) => {
      if (d.id !== id) return d;
      out = { ...d, href: undefined, ext: kind.ext, mime: kind.mime, filename: safeName(d.title, kind.ext), size: bytes.length, chunks, ver, updatedAt: nowIso(), by };
      return out;
    }),
  );
  await dropBytes(cur);
  return out!;
}

export async function deleteDoc(id: string) {
  const cur = await getDoc(id);
  if (!cur) throw new Invalid("Document not found");
  await update("documents", seed, (all) => all.filter((d) => d.id !== id));
  await dropBytes(cur);
  return cur;
}

/** Where a document is used, so the admin can warn before deleting. */
export async function usageOf(id: string): Promise<string[]> {
  const { listDisclosureOverrides } = await import("./disclosure");
  const { listNotices, listEvents, getWeek } = await import("./content");
  const out: string[] = [];
  const ov = await listDisclosureOverrides();
  for (const [k, v] of Object.entries(ov)) if (v.docId === id) out.push(`Disclosure row ${k}`);
  for (const n of await listNotices()) if (n.docId === id) out.push(`Notice: ${n.title}`);
  for (const e of await listEvents()) if (e.docId === id) out.push(`Event: ${e.title}`);
  for (const d of (await getWeek()).days) if (d.docId === id) out.push(`This week: ${d.day}`);
  return out;
}

export async function removeAllChunks() {
  const all = await listDocs();
  for (const d of all) await dropBytes(d);
}

