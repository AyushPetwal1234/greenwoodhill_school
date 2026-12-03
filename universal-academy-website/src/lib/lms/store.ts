/**
 * The demo LMS store: one JSON file, web/data/teacher.json (git-ignored), shared by the teacher and student
 * portals. Seeded from src/content/lms-demo.ts on first use; delete the file to reset the demo.
 * Writes are serialised. Uploaded files go to web/data/uploads/ (also git-ignored). Server only.
 * On Cloudflare the same names are rows in D1 (teacher.json, uploads/<id>), see src/lib/demo-store.ts.
 */
import { randomBytes } from "node:crypto";
import { seedLms } from "@/content/lms-demo";
import { getBlob, getJson, putBlob, putJson } from "@/lib/demo-store";
import type { FileMeta, LmsState } from "./types";

const FILE = "teacher.json";
const UPLOADS = "uploads";
/** Bump when the seed changes so a saved store from an older seed is replaced (2: Greenwood ICSE / ISC seed). */
const VERSION = 2;

/** Largest upload accepted (Server Actions accept 1 MB bodies by default). */
export const MAX_UPLOAD = 900 * 1024;
export const UPLOAD_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain"];

let queue: Promise<unknown> = Promise.resolve();

async function readFile(): Promise<LmsState | null> {
  const parsed = await getJson<LmsState>(FILE);
  return parsed && parsed.v === VERSION && Array.isArray(parsed.courses) ? parsed : null;
}

async function write(s: LmsState) {
  await putJson(FILE, s, 1);
}

/** The whole LMS state (seeding it on first use). */
export async function getLms(): Promise<LmsState> {
  await queue.catch(() => undefined);
  const s = await readFile();
  if (s) return s;
  return mutate((x) => x);
}

/** Apply a change and save it. Changes run one at a time. */
export function mutate<T = void>(fn: (s: LmsState) => T): Promise<T> {
  const job = queue.then(async () => {
    const s = (await readFile()) ?? seedLms(Date.now());
    const out = fn(s);
    await write(s);
    return out;
  });
  queue = job.catch(() => undefined);
  return job;
}

export const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${randomBytes(3).toString("hex")}`;

/** Save an uploaded file; returns its metadata, or an error message. */
export async function saveUpload(file: File): Promise<FileMeta | { error: string }> {
  if (!file || typeof file.arrayBuffer !== "function" || file.size === 0) return { error: "Choose a file first." };
  if (file.size > MAX_UPLOAD) return { error: "That file is over 900 KB. Try a smaller PDF or photo." };
  if (!UPLOAD_TYPES.includes(file.type)) return { error: "Use a PDF, PNG, JPG, WebP or text file." };
  const id = newId("f");
  await putBlob(`${UPLOADS}/${id}`, new Uint8Array(await file.arrayBuffer()));
  const name = file.name.replace(/[^\w.\- ()]+/g, "_").slice(0, 80) || "file";
  const meta: FileMeta = { id, name, size: file.size, type: file.type };
  await putJson(`${UPLOADS}/${id}.json`, meta, 0);
  return meta;
}

/** Read an uploaded file by id (ids are generated, so a strict pattern keeps paths inside UPLOADS). */
export async function readUpload(id: string): Promise<{ meta: FileMeta; data: Buffer } | null> {
  if (!/^f[a-z0-9]{6,20}$/.test(id)) return null;
  const meta = await getJson<FileMeta>(`${UPLOADS}/${id}.json`);
  const data = meta && (await getBlob(`${UPLOADS}/${id}`));
  return meta && data ? { meta, data: Buffer.from(data) } : null;
}
