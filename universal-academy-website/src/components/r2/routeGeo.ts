import type { BusRoute } from "@/content/r2/transport";
import { routeLine } from "@/content/r2/transport";

export type LngLat = [number, number];

const RAD = Math.PI / 180;
const M_PER_DEG = 111320;

/** Metres between two points (flat-earth, fine at city scale). */
export function metres(a: LngLat, b: LngLat) {
  const k = Math.cos(((a[1] + b[1]) / 2) * RAD);
  return Math.hypot((b[0] - a[0]) * M_PER_DEG * k, (b[1] - a[1]) * 110574);
}

/** Compass bearing in degrees (0 = north, clockwise) from a to b. */
export function bearing(a: LngLat, b: LngLat) {
  const k = Math.cos(((a[1] + b[1]) / 2) * RAD);
  const dx = (b[0] - a[0]) * k;
  const dy = b[1] - a[1];
  return ((Math.atan2(dx, dy) / RAD) + 360) % 360;
}

/** A route's driving line with distances measured along it. */
export type Track = { coords: LngLat[]; cum: number[]; len: number; stopD: number[]; ids: string[] };

export function buildTrack(r: BusRoute): Track {
  const line = routeLine(r.id);
  const coords = line.coords as LngLat[];
  const cum = [0];
  for (let i = 1; i < coords.length; i++) cum.push(cum[i - 1] + metres(coords[i - 1], coords[i]));
  return { coords, cum, len: cum[cum.length - 1] || 1, stopD: line.stopIdx.map((n) => cum[n]), ids: r.stops.map((s) => s.locality) };
}

/** Point and road bearing at distance d (metres) along the track. */
export function along(t: Track, d: number): { pos: LngLat; bearing: number } {
  const L = Math.max(0, Math.min(t.len, d));
  let lo = 0;
  let hi = t.cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t.cum[mid] <= L) lo = mid;
    else hi = mid;
  }
  const seg = t.cum[hi] - t.cum[lo] || 1;
  const f = (L - t.cum[lo]) / seg;
  const a = t.coords[lo];
  const b = t.coords[hi];
  const pos: LngLat = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  return { pos, bearing: bearing(a, b) };
}

/** Smoothed bearing: the direction from 35 m behind to 35 m ahead, so corners turn the bus gently. */
export function smoothBearing(t: Track, d: number) {
  const a = along(t, d - 35).pos;
  const b = along(t, d + 35).pos;
  return metres(a, b) < 1 ? along(t, d).bearing : bearing(a, b);
}

export const shortestAngle = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

export function boundsOf(points: LngLat[]): [LngLat, LngLat] {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
}

/* ---- times ---- */
export const parseClock = (s: string) => {
  const m = /(\d{1,2}):(\d{2})\s*(am|pm)/i.exec(s);
  if (!m) return 0;
  let h = Number(m[1]) % 12;
  if (m[3].toLowerCase() === "pm") h += 12;
  return h * 60 + Number(m[2]);
};
export const fmtClock = (mins: number) => {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const h = h24 % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")}`;
};
export const fmtClockAp = (mins: number) => `${fmtClock(mins)} ${Math.floor(mins / 60) % 24 >= 12 ? "pm" : "am"}`;

/** "6:42 – 7:02 am" for a stop: first-stop pickup window plus the minutes to reach that stop. */
export function windowAt(r: BusRoute, min: number) {
  const a = parseClock(r.pickup.from) + min;
  const b = parseClock(r.pickup.to) + min;
  const apA = Math.floor(a / 60) % 24 >= 12 ? "pm" : "am";
  const apB = Math.floor(b / 60) % 24 >= 12 ? "pm" : "am";
  return apA === apB ? `${fmtClock(a)} – ${fmtClock(b)} ${apB}` : `${fmtClockAp(a)} – ${fmtClockAp(b)}`;
}
