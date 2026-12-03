/**
 * Tiny persistence helper for the demo's runtime data (server only).
 *
 *  - Locally (`next dev`, `next start`): files under web/data/ exactly as before, e.g. data/teacher.json,
 *    data/uploads/<id>. Delete a file to reset that part of the demo.
 *  - On Cloudflare Workers (OpenNext): the D1 database `ua-demo-data` (binding UA_DB), table `docs`, one row per
 *    file name (cloudflare/migrations/0001_docs.sql). Delete a row to reset it, e.g.
 *    `npx wrangler d1 execute ua-demo-data --remote --command "DELETE FROM docs"` (see docs/CLOUDFLARE.md).
 *
 * Why D1 and not KV: KV reads are edge-cached for at least 30–60 s, so homework a teacher set took ~50 s to reach
 * the student portal on the live site. D1 is strongly consistent (one primary), so it shows up on the next load.
 * KV still holds the campus film (immutable chunks).
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type D1Stmt = { bind(...v: unknown[]): D1Stmt; first<T>(): Promise<T | null>; run(): Promise<unknown> };
type D1 = { prepare(q: string): D1Stmt };

const DATA_DIR = path.join(process.cwd(), "data");

/** The D1 binding when running on Cloudflare, otherwise null (local Node server → files). */
function d1(): D1 | null {
  // The OpenNext worker puts its context on globalThis before any route code runs; plain `next dev`/`next start`
  // never do, so check first instead of letting getCloudflareContext() throw.
  if (!(globalThis as Record<symbol, unknown>)[Symbol.for("__cloudflare-context__")]) return null;
  const env = getCloudflareContext().env as unknown as { UA_DB?: D1 };
  return env.UA_DB ?? null;
}

const file = (name: string) => path.join(DATA_DIR, name);

async function readRow(db: D1, name: string): Promise<unknown> {
  const row = await db.prepare("SELECT body FROM docs WHERE name = ?").bind(name).first<{ body: unknown }>();
  return row ? row.body : null;
}

async function writeRow(db: D1, name: string, body: string | Uint8Array) {
  await db
    .prepare(
      "INSERT INTO docs (name, body, updated_at) VALUES (?1, ?2, strftime('%Y-%m-%dT%H:%M:%fZ','now')) " +
        "ON CONFLICT(name) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at",
    )
    .bind(name, body)
    .run();
}

/** Parsed JSON, or null when missing or unreadable. */
export async function getJson<T>(name: string): Promise<T | null> {
  const db = d1();
  try {
    const text = db ? await readRow(db, name) : await fs.readFile(file(name), "utf8");
    return typeof text === "string" ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
}

/** Save JSON (`indent` only affects the local file's formatting). Local writes are atomic (tmp + rename). */
export async function putJson(name: string, value: unknown, indent = 2): Promise<void> {
  const db = d1();
  if (db) return writeRow(db, name, JSON.stringify(value));
  const f = file(name);
  await fs.mkdir(path.dirname(f), { recursive: true });
  const tmp = `${f}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(value, null, indent));
  await fs.rename(tmp, f);
}

/** Raw bytes, or null when missing. */
export async function getBlob(name: string): Promise<Uint8Array | null> {
  const db = d1();
  try {
    if (!db) return new Uint8Array(await fs.readFile(file(name)));
    const body = await readRow(db, name);
    if (body == null) return null;
    if (body instanceof ArrayBuffer) return new Uint8Array(body);
    if (ArrayBuffer.isView(body)) return new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
    if (Array.isArray(body)) return Uint8Array.from(body as number[]);
    return null;
  } catch {
    return null;
  }
}

/** Save raw bytes (D1 values max 2 MB; LMS uploads are capped at 900 KB). */
export async function putBlob(name: string, data: Uint8Array): Promise<void> {
  const db = d1();
  if (db) return writeRow(db, name, data);
  const f = file(name);
  await fs.mkdir(path.dirname(f), { recursive: true });
  await fs.writeFile(f, data);
}

/** Delete one entry: a file locally, a row on D1. Missing entries are fine. */
export async function deleteEntry(name: string): Promise<void> {
  const db = d1();
  if (db) {
    await db.prepare("DELETE FROM docs WHERE name = ?").bind(name).run();
    return;
  }
  await fs.rm(file(name), { force: true });
}
