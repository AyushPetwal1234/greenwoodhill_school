/** What the public site reads: one snapshot per request. Pages that use it must be dynamic. */
import { cache } from "react";
import { connection } from "next/server";
import { listDocs, docUrl } from "./documents";
import { publicEvents, publicNotices, publicWeek } from "./content";
import { publicDisclosure } from "./disclosure";
import { liveCredentials, getSettings } from "./settings";
import { publicVoices } from "./voices";
import { cmsGeneration } from "./store";

/**
 * On Cloudflare the snapshot is kept for 15 s per server instance (instead of six D1 reads on every render), and is
 * dropped at once by any CMS write made in the same instance. Other instances follow within 15 s; the public pages are
 * also edge-cached (cloudflare/worker.js), so the whole chain shows an edit within about a minute. Locally: no memo.
 */
const MEMO_MS = 15_000;
const g = globalThis as typeof globalThis & { __uaPublicMemo?: { at: number; gen: number; value: Promise<Snapshot> } };
const onCloudflare = () => !!(globalThis as Record<symbol, unknown>)[Symbol.for("__cloudflare-context__")];

export const getPublicCms = cache(async () => {
  await connection();
  const memo = g.__uaPublicMemo;
  if (onCloudflare() && memo && memo.gen === cmsGeneration() && Date.now() - memo.at < MEMO_MS) return memo.value;
  const value = load();
  if (onCloudflare()) {
    g.__uaPublicMemo = { at: Date.now(), gen: cmsGeneration(), value };
    value.catch(() => {
      if (g.__uaPublicMemo?.value === value) g.__uaPublicMemo = undefined;
    });
  }
  return value;
});

async function load() {
  const [notices, events, week, voices, credentials, docs] = await Promise.all([publicNotices(), publicEvents(), publicWeek(), publicVoices(), liveCredentials(), listDocs()]);
  const downloads = docs.filter((d) => d.visible && ["syllabus", "datesheet", "fee", "form", "other"].includes(d.category)).map((d) => ({ id: d.id, title: d.title, href: docUrl(d), category: d.category, cls: d.cls }));
  return { notices, events, week, voices, credentials, downloads };
}
type Snapshot = Awaited<ReturnType<typeof load>>;
export type PublicCms = Snapshot;
export { publicDisclosure, getSettings };
