#!/usr/bin/env node
/**
 * Uploads public/media/video/campus-film.mp4 to the UA_DATA KV namespace in ≤20 MiB chunks (KV values max
 * 25 MiB; Workers static assets max 25 MiB per file, and the 1080p film is ~60 MB) and writes
 * cloudflare/film.json, which cloudflare/worker.js uses to serve the film with Range support.
 *
 * Keys are `media/campus-film-<sha256 prefix>/<n>`, so a changed film gets new keys and nothing stale is served.
 * Skips the upload when cloudflare/film.json already describes this exact file (pass --force to re-upload).
 *
 *   node scripts/cf-upload-film.mjs [--force]
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const SRC = path.join(root, "public/media/video/campus-film.mp4");
const META = path.join(root, "cloudflare/film.json");
const CHUNK = 20 * 1024 * 1024;

const buf = readFileSync(SRC);
const hash = createHash("sha256").update(buf).digest("hex").slice(0, 16);
const prefix = `media/campus-film-${hash}`;
const chunks = Math.ceil(buf.length / CHUNK);

let current = {};
try {
  current = JSON.parse(readFileSync(META, "utf8"));
} catch {}
if (current.prefix === prefix && current.size === buf.length && !process.argv.includes("--force")) {
  console.log(`film: already uploaded as ${prefix} (${chunks} chunks), skipping`);
  process.exit(0);
}

const dir = mkdtempSync(path.join(tmpdir(), "ua-film-"));
try {
  for (let i = 0; i < chunks; i++) {
    const part = path.join(dir, String(i));
    writeFileSync(part, buf.subarray(i * CHUNK, Math.min((i + 1) * CHUNK, buf.length)));
    console.log(`film: uploading chunk ${i + 1}/${chunks}…`);
    execFileSync("npx", ["wrangler", "kv", "key", "put", "--remote", "--binding", "UA_DATA", `${prefix}/${i}`, "--path", part], {
      cwd: root,
      stdio: ["ignore", "ignore", "inherit"],
    });
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

const meta = {
  prefix,
  size: buf.length,
  chunkSize: CHUNK,
  chunks,
  etag: hash,
  lastModified: statSync(SRC).mtime.toUTCString(),
};
writeFileSync(META, JSON.stringify(meta, null, 2) + "\n");
console.log(`film: uploaded ${buf.length} bytes as ${prefix}/0..${chunks - 1}; wrote cloudflare/film.json`);
