/**
 * Builds src/content/r2/routeGeometry.generated.ts: SAMPLE bus routes from real Dehradun localities to
 * Greenwood Hills School, Mothrowala. The school has not published its routes; these are placeholders.
 *
 *   node scripts/maps/build-routes.mjs --cache <dir>
 *
 * Stop positions were looked up once (2026-12-03) in OpenStreetMap with Nominatim and Overpass and are written
 * below, so a re-run does not geocode again. Driving lines come from the public OSRM demo router (one request per
 * route, cached in --cache). OSRM snaps every stop to the nearest road; the school pin keeps the school's own
 * coordinate (Google Maps embed on greenwoodhillsschool.com) and each line ends with the short run from GATE to it.
 * Data (c) OpenStreetMap contributors (ODbL).
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../..");
const OUT = path.join(ROOT, "src/content/r2/routeGeometry.generated.ts");
const argCache = process.argv.indexOf("--cache");
const CACHE = argCache > 0 ? process.argv[argCache + 1] : path.join(process.env.TEMP || "/tmp", "ghs-osrm-cache");
fs.mkdirSync(CACHE, { recursive: true });

const USER_AGENT = "school-site-demo/1.0";
const OSRM = "https://router.project-osrm.org/route/v1/driving/";

/** The school's own map pin. It sits on the Suswa river line in OpenStreetMap, so it is not a routable point. */
const SCHOOL = [78.02503, 30.24496];
/**
 * Where the buses stop: the end of the lane that runs west towards the pin from the road to Daudwala (east bank, the
 * Mothrowala Road side, as the school's address says). A guess until the school confirms its gate.
 */
const GATE = [78.02692, 30.24539];

/** [lng, lat] from OpenStreetMap (what the lookup found). */
const PLACES = {
  clock: [78.04187, 30.32432], //       Clock Tower (man_made=tower)
  araghar: [78.04874, 30.30932], //     Araghar chowk (place=locality)
  nehru: [78.05498, 30.30019], //       Nehru Colony Road
  rispana: [78.05617, 30.29613], //     Rispana pull (place=locality)
  isbt: [77.99803, 30.28791], //        ISBT Dehradun (amenity=bus_station)
  kargi: [78.02394, 30.28837], //       Kargi Chowk (junction)
  banjara: [78.03588, 30.28024], //     THDC Colony Banjarawala
  raipur: [78.09491, 30.30995], //      Rāipur (place=village)
  ring: [78.07661, 30.31016], //        Ring Road
  jogiwala: [78.06559, 30.28593], //    Jogiwala chowk (place=locality)
  balawala: [78.11403, 30.25791], //    Balawala (Primary Health Centre)
  harrawala: [78.09723, 30.26025], //   Harrawala (railway station)
  miyanwala: [78.08625, 30.2628], //    Miyanwala chowk (place=locality)
  chandrabani: [77.97869, 30.28503], // Chandrabani (place=hamlet)
  subhash: [77.99015, 30.27777], //     Subhāshnagar (place=hamlet)
};

const ROUTES = {
  r1: ["clock", "araghar", "nehru", "rispana"],
  r2: ["isbt", "kargi", "banjara"],
  r3: ["raipur", "ring", "jogiwala"],
  r4: ["balawala", "harrawala", "miyanwala"],
  r5: ["chandrabani", "subhash"],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = Math.PI / 180;
const metres = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(((a[1] + b[1]) / 2) * R), (b[1] - a[1]) * 110574);

async function osrm(id, pts) {
  const file = path.join(CACHE, `osrm-${id}.json`);
  const url = OSRM + pts.map((p) => p.join(",")).join(";") + "?overview=full&geometries=geojson&steps=false";
  if (fs.existsSync(file)) {
    const c = JSON.parse(fs.readFileSync(file, "utf8"));
    if (c.url === url) return c.data;
  }
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  const data = await res.json();
  if (data.code !== "Ok") throw new Error(`OSRM ${id}: ${data.code} ${data.message ?? ""}`);
  fs.writeFileSync(file, JSON.stringify({ url, data }));
  await sleep(1100);
  return data;
}

/** Douglas-Peucker on [lng, lat], tolerance in metres, endpoints kept. */
function simplify(pts, tol) {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  const k = Math.cos(pts[0][1] * R);
  const xy = pts.map((p) => [p[0] * 111320 * k, p[1] * 110574]);
  while (stack.length) {
    const [a, b] = stack.pop();
    let best = -1;
    let dmax = 0;
    const [ax, ay] = xy[a];
    const [bx, by] = xy[b];
    const L = Math.hypot(bx - ax, by - ay) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - xy[i][1]) - (ax - xy[i][0]) * (by - ay)) / L;
      if (d > dmax) {
        dmax = d;
        best = i;
      }
    }
    if (dmax > tol && best > 0) {
      keep[best] = 1;
      stack.push([a, best], [best, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

const r5 = (v) => Math.round(v * 1e5) / 1e5;
const stopCoords = { school: SCHOOL };
const kmToSchool = {};
const routeLines = {};
const report = [];

/** Turn angle (degrees) of a line at vertex n, measured 60 m either side. */
function turnAt(c, n) {
  let a = n;
  let b = n;
  while (a > 0 && metres(c[a], c[n]) < 60) a--;
  while (b < c.length - 1 && metres(c[b], c[n]) < 60) b++;
  const h1 = Math.atan2(c[n][1] - c[a][1], c[n][0] - c[a][0]);
  const h2 = Math.atan2(c[b][1] - c[n][1], c[b][0] - c[n][0]);
  let t = Math.abs(((h2 - h1) * 180) / Math.PI) % 360;
  return t > 180 ? 360 - t : t;
}

/**
 * A stop that sits just off the through road (a station forecourt, a slip road, the far side of a divided road) makes
 * the bus leave the road and come back. When the stop before -> this stop -> the stop after is more than 250 m longer
 * than driving straight from the stop before to the stop after, the stop moves to the nearest point of that straight
 * drive, if that is close (200 m; MAX_SHIFT for places whose OSM point is set back from the road).
 */
// the railway station is set back from Haridwar Road; the colony's named road is a slip road beside it
const MAX_SHIFT = { harrawala: 350, nehru: 300 };
async function straighten(id, ids) {
  const data = await osrm(id, [...ids.map((s) => PLACES[s]), GATE]);
  const legs = data.routes[0].legs.map((l) => l.distance);
  for (let s = 1; s < ids.length; s++) {
    const prev = PLACES[ids[s - 1]];
    const next = s + 1 < ids.length ? PLACES[ids[s + 1]] : GATE;
    const via = await osrm(`${id}-${ids[s]}-bypass`, [prev, next]);
    const detour = legs[s - 1] + legs[s] - via.routes[0].distance;
    if (detour < 250) continue;
    let best = null;
    let bd = Infinity;
    for (const c of via.routes[0].geometry.coordinates) {
      const d = metres(c, PLACES[ids[s]]);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    if (bd <= (MAX_SHIFT[ids[s]] ?? 200)) {
      console.log(`${id}: ${ids[s]} cost a ${detour.toFixed(0)} m detour; moved ${bd.toFixed(0)} m onto the through road`);
      PLACES[ids[s]] = best;
    } else console.log(`${id}: ${ids[s]} costs a ${detour.toFixed(0)} m detour, through road ${bd.toFixed(0)} m away, left as is`);
  }
}

/** Cuts small loops (one-way blocks, turning circles): where the line comes back within 25 m of itself. */
function deloop(seg) {
  const out = seg.slice();
  for (let i = 0; i < out.length - 2; i++) {
    for (let j = out.length - 1; j > i + 1; j--) {
      if (metres(out[i], out[j]) < 25) {
        let len = 0;
        for (let k = i + 1; k <= j; k++) len += metres(out[k - 1], out[k]);
        if (len > 120 && len < 2500) out.splice(i + 1, j - i - 1);
        break;
      }
    }
  }
  return out;
}

/** Where each snapped stop sits on a line (searching forward). */
function locate(line, wps) {
  const at = [];
  let from = 0;
  for (const w of wps) {
    let best = from;
    let bd = Infinity;
    for (let i = from; i < line.length; i++) {
      const d = metres(line[i], w);
      if (d < bd) {
        bd = d;
        best = i;
      }
      if (d < 0.5) break;
    }
    at.push(best);
    from = best;
  }
  at[at.length - 1] = line.length - 1;
  return at;
}

for (const [id, ids] of Object.entries(ROUTES)) await straighten(id, ids);

for (const [id, ids] of Object.entries(ROUTES)) {
  const data = await osrm(id, [...ids.map((s) => PLACES[s]), GATE]);
  const route = data.routes[0];
  const line = route.geometry.coordinates;
  const wps = data.waypoints.map((w) => w.location);
  const at = locate(line, wps);
  // simplify each leg on its own so stops stay on vertices
  const coords = [];
  const stopIdx = [];
  for (let s = 0; s < at.length - 1; s++) {
    const seg = simplify(deloop(line.slice(at[s], at[s + 1] + 1)), 5);
    if (s === 0) coords.push(seg[0]);
    stopIdx.push(coords.length - 1);
    coords.push(...seg.slice(1));
  }
  // the short run from the gate to the school's own pin
  coords.push(SCHOOL);
  stopIdx.push(coords.length - 1);

  ids.forEach((sid, i) => (stopCoords[sid] = wps[i].map(r5)));
  // km from each stop to the school along this route
  const legKm = route.legs.map((l) => l.distance / 1000);
  const legMin = route.legs.map((l) => l.duration / 60);
  ids.forEach((sid, i) => {
    const km = legKm.slice(i).reduce((a, b) => a + b, 0);
    kmToSchool[sid] = Math.min(kmToSchool[sid] ?? Infinity, km);
  });
  routeLines[id] = { km: Math.round(route.distance / 100) / 10, stopIdx, coords: coords.map((c) => c.map(r5)) };
  // sample bus minutes: car time x 1.6 plus a minute per stop
  let t = 0;
  const mins = [0];
  for (let i = 0; i < legMin.length; i++) mins.push(Math.round((t += legMin[i] * 1.6 + 1)));
  const hooks = ids.filter((_, s) => s > 0 && turnAt(coords, stopIdx[s]) > 110);
  if (hooks.length) report.push(`${id}: turns sharply at ${hooks.join(", ")}`);
  report.push(`${id}: ${(route.distance / 1000).toFixed(1)} km, car ${(route.duration / 60).toFixed(0)} min, bus minutes ${mins.join(" / ")}, snaps ${data.waypoints.map((w) => w.distance.toFixed(0) + "m").join(" ")}, ${line.length} -> ${coords.length} pts`);
}

const approxKm = Object.fromEntries(Object.entries(kmToSchool).map(([k, v]) => [k, Math.max(1, Math.round(v))]));
approxKm.school = 1;

const out = `// GENERATED by scripts/maps/build-routes.mjs from OpenStreetMap data (Nominatim and Overpass lookups, OSRM demo router).
// Do not edit by hand. Stop coordinates are [lng, lat], snapped to the nearest road; "school" is the school's own map pin
// (Greenwood Hills School, Mothrowala). Route lines are driving geometry between the stops, simplified to about 5 m.
// Data (c) OpenStreetMap contributors (ODbL). These are SAMPLE routes: the school has not published its routes.
export const stopCoords: Record<string, [number, number]> = ${JSON.stringify(stopCoords)};
export const approxKm: Record<string, number> = ${JSON.stringify(approxKm)};
export const routeLines: Record<string, { km: number; stopIdx: number[]; coords: [number, number][] }> = ${JSON.stringify(routeLines)};
`;
fs.writeFileSync(OUT, out);
console.log(report.join("\n"));
console.log("approxKm", approxKm);
console.log("wrote", path.relative(ROOT, OUT), (out.length / 1024).toFixed(1) + " KB");
