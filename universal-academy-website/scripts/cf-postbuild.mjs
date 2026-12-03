#!/usr/bin/env node
/**
 * Runs after `opennextjs-cloudflare build`, before deploy/preview. Prepares .open-next/assets (what gets uploaded
 * as Workers static assets):
 *  - removes the campus film (served from KV by cloudflare/worker.js; it is over the 25 MiB asset limit),
 *  - writes _headers (X-Robots-Tag on every static file; immutable cache on hashed /_next/static files, a week plus
 *    stale-while-revalidate on /media, /brand, /mockups),
 *  - refuses to continue if any file is over 25 MiB or anything looks like local runtime data / source material.
 */
import { existsSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const assets = path.join(root, ".open-next/assets");
if (!existsSync(assets)) throw new Error("No .open-next/assets — run `opennextjs-cloudflare build` first.");

rmSync(path.join(assets, "media/video/campus-film.mp4"), { force: true });
// Next's file tracing copies the local demo data (web/data/*.json) next to the server function because the
// stores read it with fs. The Worker never reads it (KV on Cloudflare), so make sure it can't travel along.
rmSync(path.join(root, ".open-next/server-functions/default/data"), { recursive: true, force: true });

// @opennextjs/aws 4.2 does `import cookieParser from "cookie"`, but cookie 1.x is CommonJS with `__esModule` set
// and no default export, so the bundle calls `import_cookie.default.parse` on undefined: every request that
// carries a Cookie header then fails with a 500. Fall back to the module itself.
{
  const { readFileSync } = await import("node:fs");
  const RE = /\b(import_cookie\d*)\.default\.(parse|serialize)\(/g;
  let patched = 0;
  (function fix(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name !== "assets" && e.name !== "node_modules") fix(f);
      } else if (/\.(mjs|js)$/.test(e.name)) {
        const src = readFileSync(f, "utf8");
        if (!RE.test(src)) continue;
        RE.lastIndex = 0;
        writeFileSync(f, src.replace(RE, (_m, v, fn) => { patched++; return `(${v}.default??${v}).${fn}(`; }));
      }
    }
  })(path.join(root, ".open-next"));
  console.log(`cf-postbuild: patched ${patched} cookie default-import call(s)`);
}

writeFileSync(
  path.join(assets, "_headers"),
  `/*
  X-Robots-Tag: noindex, nofollow

/_next/static/*
  Cache-Control: public,max-age=31536000,immutable

# Unhashed static files (photos, brand art, documents, map posters, the MapLibre worker): a week, then they may be
# shown stale for a day while the browser or edge refreshes them. Replace a file under a new name to force an update.
/media/*
  Cache-Control: public,max-age=604800,stale-while-revalidate=86400
/brand/*
  Cache-Control: public,max-age=604800,stale-while-revalidate=86400
/mockups/*
  Cache-Control: public,max-age=604800,stale-while-revalidate=86400
/docs/*
  Cache-Control: public,max-age=86400,stale-while-revalidate=604800
`,
);

// cloudflare/worker.js puts this id in every edge-cache key, so HTML cached for an older build is never served.
writeFileSync(path.join(root, "cloudflare/build.json"), JSON.stringify({ id: Date.now().toString(36) }) + "\n");

const MAX = 25 * 1024 * 1024;
const problems = [];
let count = 0;
let bytes = 0;
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    const rel = path.relative(assets, p);
    if (e.isDirectory()) {
      if (/^(data|_source)$/i.test(e.name)) problems.push(`unexpected folder ${rel}`);
      walk(p);
      continue;
    }
    count++;
    const { size } = statSync(p);
    bytes += size;
    if (size > MAX) problems.push(`${rel} is ${(size / 1048576).toFixed(1)} MiB (limit 25 MiB)`);
    if (/^(student|teacher|alumni|submissions)\.json$/.test(e.name)) problems.push(`runtime data file ${rel}`);
  }
})(assets);

if (problems.length) {
  console.error("cf-postbuild: refusing to deploy:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`cf-postbuild: ${count} static files, ${(bytes / 1048576).toFixed(0)} MiB, none over 25 MiB; film excluded; _headers written`);
