/**
 * Renders the still maps from the live map style (MapLibre + OpenFreeMap tiles, data (c) OpenStreetMap contributors):
 *
 *   public/media/r2/routes-{d,e}-{light,dark}.webp   2400 x 2000  bus network poster (ROUTES_CAM), routes in pale ink
 *   public/media/r2/school-map-{d,e}.webp            2400 x 1560  illustrated neighbourhood map (SCHOOL_CAM), no labels
 *   public/media/slots/d-footer-map.webp              920 x 518   simple street map with a pin (slot stand-in)
 *   public/media/slots/e-map.webp                     724 x 340   the same, narrower
 *
 *   node scripts/maps/render-posters.mjs [--only routes|school|slots] [--out <dir>] [--debug <dir>]
 *
 * Needs Google Chrome (playwright-core, channel "chrome") and network access to tiles.openfreemap.org. Cameras,
 * palettes, the style and the routes come from the site's own modules, so the pictures line up with the SVG drawn
 * over them. --debug writes labelled PNGs of the school map to <dir> to help place the hand-written names.
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../..");
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const ONLY = arg("--only");
const DEBUG = arg("--debug");
const want = (k) => !ONLY || ONLY === k;

/* ---- the site's modules, bundled for the browser ---- */
const entry = `
import { buildStyle } from "@/components/r2/map/style";
import { makePalette, mix, SKINS } from "@/components/r2/map/palette";
import { ROUTES_CAM, SCHOOL_CAM } from "@/components/r2/map/cams";
import { routes, SCHOOL_POINT } from "@/content/r2/transport";
import { routeLines } from "@/content/r2/routeGeometry.generated";
window.GEN = { buildStyle, makePalette, mix, SKINS, ROUTES_CAM, SCHOOL_CAM, routes, SCHOOL_POINT, routeLines };
`;
const bundle = await build({
  stdin: { contents: entry, resolveDir: ROOT, loader: "ts" },
  bundle: true,
  format: "iife",
  platform: "browser",
  write: false,
  tsconfig: path.join(ROOT, "tsconfig.json"),
  logLevel: "warning",
});
const genJs = bundle.outputFiles[0].text;

/* ---- a tiny local server: the page, the bundle and MapLibre from node_modules ---- */
const ML = path.join(ROOT, "node_modules/maplibre-gl/dist");
const PAGE = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/ml/maplibre-gl.css">
<style>
  html, body { margin: 0; background: #fff; }
  #stage { position: relative; overflow: hidden; }
  #stage > .layer { position: absolute; inset: 0; }
  .maplibregl-ctrl-attrib, .maplibregl-ctrl-logo { display: none !important; }
</style></head><body>
<div id="stage"></div>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <!-- watercolour: wobbly, soft edges for parks, woods and water -->
    <filter id="wc" x="-2%" y="-2%" width="104%" height="104%">
      <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="7" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.9"/>
    </filter>
    <!-- ink: a slightly rough, hand-drawn edge for the roads -->
    <filter id="ink" x="-1%" y="-1%" width="102%" height="102%">
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="3" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <!-- paper: long fibres plus fine grain -->
    <filter id="paper" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.32" numOctaves="2" seed="11" result="fib"/>
      <feColorMatrix in="fib" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.33  0 0 0 0 0.2  0 0 0 0.9 -0.32" result="fibA"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="5" result="gr"/>
      <feColorMatrix in="gr" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.18  0 0 0 0.55 -0.18" result="grA"/>
      <feMerge><feMergeNode in="fibA"/><feMergeNode in="grA"/></feMerge>
    </filter>
  </defs>
</svg>
<script src="/gen.js"></script>
<script type="module">
  import * as ml from "/ml/maplibre-gl.mjs";
  ml.setWorkerUrl(location.origin + "/ml/maplibre-gl-worker.mjs");
  window.ml = ml;
  window.mlReady = true;
</script>
</body></html>`;

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const send = (type, body) => (res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" }), res.end(body));
  if (u === "/" || u === "/index.html") return send("text/html; charset=utf-8", PAGE);
  if (u === "/gen.js") return send("text/javascript", genJs);
  if (u.startsWith("/ml/")) {
    const f = path.join(ML, path.basename(u));
    if (fs.existsSync(f)) return send(f.endsWith(".css") ? "text/css" : "text/javascript", fs.readFileSync(f));
  }
  res.writeHead(404).end();
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1200, height: 1000 } });
const page = await ctx.newPage();
page.setDefaultTimeout(300000);
page.on("console", (m) => m.type() === "error" && console.log("  [page]", m.text()));
page.on("pageerror", (e) => console.log("  [page error]", e.message));
await page.goto(ORIGIN + "/");
await page.waitForFunction(() => window.mlReady && window.GEN, null, { timeout: 30000 });

/**
 * Builds the stage in the page: a stack of layers, each either a map (style spec built in the page) or a paper div.
 * `spec` is evaluated inside the page, where GEN and ml exist.
 */
async function shoot(w, h, spec, out, { quality = 82 } = {}) {
  await page.setViewportSize({ width: w, height: h });
  const ok = await page.evaluate(
    async ({ w, h, spec }) => {
      const G = window.GEN;
      const stage = document.getElementById("stage");
      stage.innerHTML = "";
      stage.style.width = w + "px";
      stage.style.height = h + "px";
      const layers = new Function("G", `return (${spec})(G);`)(G);
      const maps = [];
      for (const L of layers) {
        const el = document.createElement("div");
        el.className = "layer";
        if (L.css) el.style.cssText += L.css;
        if (L.html) el.innerHTML = L.html;
        stage.appendChild(el);
        if (!L.style) continue;
        const map = new window.ml.Map({
          container: el, style: L.style, center: L.cam.center, zoom: L.cam.zoom, interactive: false,
          attributionControl: false, fadeDuration: 0, pixelRatio: 2, canvasContextAttributes: { antialias: true, preserveDrawingBuffer: true },
        });
        maps.push(
          new Promise((res) => {
            const t = setTimeout(() => res(false), 90000);
            map.once("load", () => {
              for (const s of L.sources ?? []) map.addSource(s.id, s.src);
              for (const l of L.layers ?? []) map.addLayer(l);
              map.once("idle", () => (clearTimeout(t), res(true)));
              map.triggerRepaint();
            });
          }),
        );
      }
      const r = await Promise.all(maps);
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      return r.every(Boolean);
    },
    { w, h, spec: spec.toString() },
  );
  if (!ok) throw new Error(`map did not finish loading for ${out}`);
  await page.waitForTimeout(400);
  // the SVG filters are slow in software WebGL: allow a long screenshot
  const png = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: w, height: h }, timeout: 300000 });
  const img = sharp(png);
  const meta = await img.metadata();
  if (meta.width !== w * 2 && !out.endsWith(".png")) console.log(`  note: ${out} is ${meta.width} x ${meta.height}`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  if (out.endsWith(".png")) fs.writeFileSync(out, png);
  else await img.webp({ quality, effort: 6 }).toFile(out);
  console.log("wrote", path.relative(ROOT, out), `${meta.width} x ${meta.height}`, (fs.statSync(out).size / 1024).toFixed(0) + " KB");
}

/** --out <dir> writes the pictures there instead of public/media (for a trial run). */
const MEDIA = arg("--out") ?? path.join(ROOT, "public/media");

/* ---- 1. bus network posters ---- */
if (want("routes")) {
  for (const skin of ["d-light", "e-light", "d-dark", "e-dark"]) {
    const spec = `(G) => {
      const pal = G.makePalette(G.SKINS["${skin}"]);
      const w = (a, b) => ["interpolate", ["linear"], ["zoom"], 10, a, 15, b];
      const lines = { type: "FeatureCollection", features: G.routes.map((r) => ({ type: "Feature", properties: { dim: G.mix(r.color, pal.land, 0.5) }, geometry: { type: "LineString", coordinates: G.routeLines[r.id].coords } })) };
      return [{
        style: G.buildStyle(pal), cam: G.ROUTES_CAM,
        sources: [{ id: "routes", src: { type: "geojson", data: lines } }],
        layers: [{ id: "r-dim", type: "line", source: "routes", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "dim"], "line-opacity": 0.9, "line-width": w(1.6, 3.2) } }],
      }];
    }`;
    const [dir, tone] = skin.split("-");
    await shoot(1200, 1000, spec, path.join(MEDIA, `r2/routes-${dir}-${tone}.webp`));
  }
}

/* ---- 2. illustrated neighbourhood map ---- */
const illustrated = (tint, labels) => `(G) => {
  const base = G.makePalette(G.SKINS["d-light"]);
  const paper = "${tint.paper}";
  const pal = { ...base,
    land: paper, paper, residential: G.mix("#d9c39a", paper, 0.35), built: G.mix("#cdb489", paper, 0.4),
    park: "#a9c79b", wood: "#93bb8c", farm: G.mix("#c9d49a", paper, 0.45), water: "#8dbacb", waterEdge: "#6f9fb3",
    roadMinor: "#f6eedb", roadMinorCase: "#c8b892", roadMajor: "#f7eedc", roadMajorCase: "#5a4d39",
    roadTrunk: "#f7eedc", roadTrunkCase: "#4a3f2e", rail: "#8a7a5c", building: "#cdb68c",
    label: "#3b2a14", labelSoft: "#5b4a30", labelWater: "#2f6f90", halo: "#f4e6c4",
  };
  const cam = G.SCHOOL_CAM;
  // lanes as cream lines with a light ink edge (the default style only cases them from zoom 14.6)
  const roads = G.buildStyle(pal, { only: "roads", clear: true, roadScale: 1.55 });
  for (const l of roads.layers) {
    if (l.id === "minor-hair") l.layout = { ...l.layout, visibility: "none" };
    if (l.id === "minor-case") Object.assign(l, { minzoom: 12, paint: { "line-color": "#cbbb95", "line-width": 2.7 } });
    if (l.id === "minor") Object.assign(l, { minzoom: 12, paint: { "line-color": pal.roadMinor, "line-width": 1.6 } });
  }
  const out = [
    { css: "background:" + paper },
    { style: G.buildStyle(pal, { only: "fills", clear: true }), cam, css: "filter:url(#wc)" },
    { style: roads, cam, css: "filter:url(#ink)" },
    { html: '<svg width="100%" height="100%" style="display:block"><rect width="100%" height="100%" filter="url(#paper)"/></svg>', css: "mix-blend-mode:multiply;opacity:${tint.grain}" },
  ];
  ${labels ? 'out.push({ style: G.buildStyle(pal, { only: "labels", clear: true }), cam });' : ""}
  return out;
}`;

if (want("school")) {
  const tints = { d: { paper: "#e8dcc0", grain: 0.13 }, e: { paper: "#e8ddc3", grain: 0.13 } };
  for (const dir of ["d", "e"]) await shoot(1200, 780, illustrated(tints[dir], false), path.join(MEDIA, `r2/school-map-${dir}.webp`), { quality: 80 });
  if (DEBUG) await shoot(1200, 780, illustrated(tints.d, true), path.join(DEBUG, "school-map-labels.png"));
}

/* ---- 3. simple street maps for the two map slots ---- */
if (want("slots")) {
  for (const [file, w, h] of [["slots/d-footer-map.webp", 460, 259], ["slots/e-map.webp", 362, 170]]) {
    const spec = `(G) => {
      const base = G.makePalette(G.SKINS["d-light"]);
      const land = "#eef2ea";
      const road = "#a9cdb5";
      const pal = { ...base, land, paper: land, residential: land, built: land, park: "#e3ece0", wood: "#e3ece0", farm: land,
        water: "#d5e6ea", waterEdge: "#c3d9de", roadMinor: road, roadMinorCase: road, roadMajor: road, roadMajorCase: road,
        roadTrunk: "#007046", roadTrunkCase: "#007046", rail: land, building: land };
      const sp = G.SCHOOL_POINT;
      const strip = Math.round(${h} * 0.11);
      // the camera puts the school (the pin's tip) strip + 4 px above the middle, clear of the caption strip
      const z = 15.3;
      const dpp = 360 / (512 * Math.pow(2, z));
      const cam = { center: [sp.lng, sp.lat - (strip + 4) * dpp * Math.cos((sp.lat * Math.PI) / 180)], zoom: z };
      const style = G.buildStyle(pal, { labels: "none" });
      // the main roads in brand green, the rest as pale lines
      for (const l of style.layers) {
        if (l.id === "major" || l.id === "trunk") l.paint["line-color"] = "#007046";
        if (l.id === "major-case" || l.id === "trunk-case") l.paint["line-color"] = "#007046";
        if (l.id === "building") l.paint["fill-opacity"] = 0;
      }
      return [
        { style, cam },
        { html: '<svg viewBox="0 0 24 32" width="30" height="40" style="position:absolute;left:50%;top:calc(50% - ' + (strip + 4) + 'px);transform:translate(-50%,-100%);filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.25))"><path d="M12 31C12 31 2 19 2 11.5a10 10 0 0 1 20 0C22 19 12 31 12 31z" fill="#fd4c0e" stroke="#fff" stroke-width="1.6"/><circle cx="12" cy="11.5" r="3.6" fill="#fff"/></svg>' },
        { html: '<div style="position:absolute;left:0;right:0;bottom:0;height:' + (strip * 2) + 'px;background:#f7f4ea;border-top:1px solid #e6e1d2;display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 ' + Math.max(9.5, ${h} / 27) + 'px/1.25 Helvetica, Arial, sans-serif;color:#3a3a3a"><span>Mothrowala Road, Daudwala</span><span style="font-weight:400;font-size:0.85em;opacity:.85">© OpenStreetMap contributors</span></div>' },
      ];
    }`;
    await shoot(w, h, spec, path.join(MEDIA, file), { quality: 82 });
  }
}

await browser.close();
server.close();
