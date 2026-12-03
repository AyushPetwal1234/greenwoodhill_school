/**
 * Storage for the CMS: JSON documents through the demo store (files locally, D1 on Cloudflare).
 * `read` returns the stored value, or the seed built from the static site content when nothing was saved yet.
 * `update` is a serialised read-modify-write, so two quick saves cannot overwrite each other.
 */
import { getJson, putJson, deleteEntry } from "@/lib/demo-store";

const g = globalThis as typeof globalThis & { __uaCmsLocks?: Map<string, Promise<unknown>>; __uaCmsGen?: number };
const locks = () => (g.__uaCmsLocks ??= new Map());

/** Bumped by every CMS write in this server instance; lets the short-lived public snapshot (public.ts) drop itself. */
export const cmsGeneration = () => g.__uaCmsGen ?? 0;
const bump = () => void (g.__uaCmsGen = cmsGeneration() + 1);

export const KEYS = {
  documents: "cms/documents.json",
  notices: "cms/notices.json",
  events: "cms/events.json",
  week: "cms/week.json",
  voices: "cms/voices.json",
  disclosure: "cms/disclosure.json",
  settings: "cms/settings.json",
  activity: "cms/activity.json",
  enquiries: "cms/enquiries.json",
} as const;
export type Key = keyof typeof KEYS;

export async function read<T>(key: Key, seed: () => T): Promise<T> {
  const v = await getJson<T>(KEYS[key]);
  return v ?? seed();
}

export async function update<T>(key: Key, seed: () => T, fn: (cur: T) => T | Promise<T>): Promise<T> {
  const name = KEYS[key];
  const prev = locks().get(name) ?? Promise.resolve();
  const job = prev.catch(() => undefined).then(async () => {
    const cur = (await getJson<T>(name)) ?? seed();
    const next = await fn(cur);
    await putJson(name, next);
    bump();
    return next;
  });
  locks().set(name, job);
  return job;
}

export async function clearKey(key: Key) {
  await deleteEntry(KEYS[key]);
  bump();
}

export const uid = (p = "") => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

/** Today in India (the school's date), as YYYY-MM-DD. */
export const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
export const istHour = () => new Date(Date.now() + 5.5 * 3600e3).getUTCHours();
export const nowIso = () => new Date().toISOString();
