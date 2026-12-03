#!/usr/bin/env node
/**
 * Warms the live site after a deploy, so the first real visitor does not pay for a cold render or a cold image resize.
 *  1. Requests every public page (no cookies), which fills the edge cache of the colo this machine reaches.
 *  2. Reads the page HTML for next/image URLs and requests the sizes a phone (390 px, 2x) and a laptop (1440 px, 1x) pick,
 *     asking for AVIF only (the format Chrome, Edge, Firefox and current Safari ask for), which keeps the
 *     "unique transformations" count of the free Cloudflare Images plan low.
 *  3. Requests the few images that scripts load by URL (3D book textures, startup poster) at the sizes they use.
 *  Other colos fill their own cache on the first visit there; only the image resizer is shared across them.
 *
 *   node scripts/cf-warm.mjs [baseUrl]      (default: UA_URL or https://ua-demo.hidden-band-24e2.workers.dev)
 */
const BASE = (process.argv[2] || process.env.UA_URL || "https://ua-demo.hidden-band-24e2.workers.dev").replace(/\/$/, "");
const PAGES = ["/", "/d", "/d/admissions", "/d/sports", "/d/transport", "/d/disclosure", "/e", "/e/admissions", "/e/sports", "/e/transport", "/e/disclosure", "/a", "/b", "/c", "/alumni", "/mockups", "/mockups/e1", "/mockups/e2", "/mockups/e3", "/mockups/e4", "/mockups/e5", "/mockups/e6", "/image-lab"];
/** Images that scripts request by URL (src/components/e/book/scene.ts, src/components/e/Intro.tsx). */
const EXTRA = [
  ["/media/campus-sportsday.jpg", 384],
  ["/media/dance-solo.jpg", 384],
  ["/media/award-stage.jpg", 384],
  ["/media/film-campus-2.jpg", 640],
];
const VIEWPORTS = [{ w: 390, dpr: 2 }, { w: 1440, dpr: 1 }];
const UA = "Mozilla/5.0 (compatible; ua-warm)";

const entities = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');

/** Width in CSS px that a `sizes` attribute resolves to for a viewport (handles `(max-width: N) Xvw`, `Xvw`, `Npx`). */
function sizeFor(sizes, vw) {
  for (const part of (sizes || "100vw").split(",")) {
    const m = /^\s*(?:\(\s*(min|max)-width:\s*(\d+)px\s*\)\s*)?(?:calc\(([^)]*)\)|(\d+(?:\.\d+)?)(vw|px))\s*$/.exec(part);
    if (!m) continue;
    const [, kind, n, calc, num, unit] = m;
    if (kind === "max" && !(vw <= +n)) continue;
    if (kind === "min" && !(vw >= +n)) continue;
    if (calc) return vw; // rare; be generous
    return unit === "vw" ? (vw * +num) / 100 : +num;
  }
  return vw;
}

function candidates(html) {
  const out = new Set();
  // <img srcset=... sizes=...> and <link imagesrcset=... imagesizes=...>
  for (const m of html.matchAll(/<(?:img|source|link)\b[^>]*>/g)) {
    const tag = m[0];
    const set = /\b(?:image)?srcset="([^"]*)"/i.exec(tag)?.[1];
    if (!set) continue;
    const sizes = /\b(?:image)?sizes="([^"]*)"/i.exec(tag)?.[1] ?? "100vw";
    const list = entities(set).split(/,\s+(?=\/)/).map((e) => {
      const [url, d] = e.trim().split(/\s+/);
      return { url, w: Number(/[?&]w=(\d+)/.exec(url)?.[1] ?? 0), x: /x$/.test(d || "") ? parseFloat(d) : 0 };
    }).filter((c) => c.url.startsWith("/_next/image"));
    if (!list.length) continue;
    if (list.every((c) => c.x)) {
      // density descriptors (1x, 2x): take the one that matches each device pixel ratio
      for (const { dpr } of VIEWPORTS) out.add((list.find((c) => c.x >= dpr) ?? list[list.length - 1]).url);
      continue;
    }
    for (const { w, dpr } of VIEWPORTS) {
      const need = sizeFor(entities(sizes), w) * dpr;
      const sorted = [...list].sort((a, b) => a.w - b.w);
      out.add((sorted.find((c) => c.w >= need) ?? sorted[sorted.length - 1]).url);
    }
  }
  // plain <img src="/_next/image?...">
  for (const m of html.matchAll(/(?:src|href)="(\/_next\/image\?[^"]*)"/g)) out.add(entities(m[1]));
  return out;
}

async function pool(items, n, fn) {
  const queue = [...items];
  const results = [];
  await Promise.all(Array.from({ length: n }, async () => {
    while (queue.length) results.push(await fn(queue.shift()));
  }));
  return results;
}

const t0 = Date.now();
const images = new Set(EXTRA.map(([src, w]) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=85`));
let pagesOk = 0;
await pool(PAGES, 4, async (p) => {
  try {
    const res = await fetch(BASE + p, { headers: { "User-Agent": UA } });
    const html = await res.text();
    if (res.ok) pagesOk++;
    else console.warn(`  ${p}: HTTP ${res.status}`);
    for (const u of candidates(html)) images.add(u);
  } catch (err) {
    console.warn(`  ${p}: ${err.message}`);
  }
});

// /e has a second HTML variant for returning visitors (no intro overlay): the "ua-e-seen" cookie is part of the cache key.
await pool(PAGES.filter((p) => /^\/e(\/|$)/.test(p)), 4, async (p) => {
  try {
    await (await fetch(BASE + p, { headers: { "User-Agent": UA, Cookie: "ua-e-seen=1" } })).arrayBuffer();
  } catch (err) {
    console.warn(`  ${p} (returning visitor): ${err.message}`);
  }
});

let imgOk = 0;
let imgBad = 0;
await pool([...images], 4, async (u) => {
  try {
    let res = await fetch(BASE + u, { headers: { Accept: "image/avif,image/webp,*/*", "User-Agent": UA } });
    await res.arrayBuffer();
    if (res.status === 503) {
      // the resizer sheds load when hit hard: wait a moment and ask once more
      await new Promise((r) => setTimeout(r, 1500));
      res = await fetch(BASE + u, { headers: { Accept: "image/avif,image/webp,*/*", "User-Agent": UA } });
      await res.arrayBuffer();
    }
    if (res.ok) imgOk++;
    else {
      imgBad++;
      console.warn(`  ${u}: HTTP ${res.status}`);
    }
  } catch (err) {
    imgBad++;
    console.warn(`  ${u}: ${err.message}`);
  }
});
console.log(`cf-warm: ${pagesOk}/${PAGES.length} pages, ${imgOk}/${images.size} images warmed in ${((Date.now() - t0) / 1000).toFixed(1)} s${imgBad ? ` (${imgBad} failed)` : ""}`);
