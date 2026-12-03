import { rng } from "@/components/a/hooks";
import { secPerMin } from "./timeline";

/*
 * Where things are on the campus (coordinates from direction A's model) and what every figure does all day.
 * A figure's whole day is a "tape" of segments, so its position is a pure function of the time. That makes
 * scrubbing exact and cheap: no steering, no state, no allocations.
 */
export type P2 = [number, number];

export const GATE_Z = 44.6;
export const BUS_Z = 54.4;
export const CURB_Z = 52.4;
export const BUS_X = [-14, 6, 26, 46];
export const NB = BUS_X.length;
const BUS_ARRIVE = [409, 422, 435, 447];
const BUS_HOME = [828, 836, 844, 852]; // school ends 1:45 pm
export const FIELD: P2 = [3, 7];
const WALK = 24; // world units per story second
const RUN = 30;

/** Ground height under a figure: the assembly platform in front of the main block is 1.2 high. */
export const groundY = (x: number, z: number) => {
  if (x > -32.5 && x < 4.5 && z < -22.4) return z < -23.4 ? 1.24 : 1.24 * (z + 22.4) / -1.0;
  return 0.06;
};

/* ----- the track (white lanes on the field texture) ----- */
const S_STRAIGHT = 15;
export const trackLen = (lane: number) => {
  const rb = 0.0573 * (329 - 30 * lane);
  const ra = 0.0586 * (329 - 30 * lane);
  return { ra, rb, cap: (Math.PI * (ra + rb)) / 2, total: 2 * S_STRAIGHT + Math.PI * (ra + rb) };
};
export function trackPos(lane: number, p: number, out: P2) {
  const { ra, rb, cap, total } = trackLen(lane);
  const q = ((p % total) + total) % total;
  const [cx, cz] = FIELD;
  const h = S_STRAIGHT / 2;
  if (q < S_STRAIGHT) {
    out[0] = cx - h + q;
    out[1] = cz - rb;
  } else if (q < S_STRAIGHT + cap) {
    const a = ((q - S_STRAIGHT) / cap) * Math.PI;
    out[0] = cx + h + ra * Math.sin(a);
    out[1] = cz - rb * Math.cos(a);
  } else if (q < 2 * S_STRAIGHT + cap) {
    out[0] = cx + h - (q - S_STRAIGHT - cap);
    out[1] = cz + rb;
  } else {
    const a = ((q - 2 * S_STRAIGHT - cap) / cap) * Math.PI;
    out[0] = cx - h - ra * Math.sin(a);
    out[1] = cz + rb * Math.cos(a);
  }
}

/* ----- football: ten players who drift after a ball ----- */
const SP_SPORT = secPerMin(780);
const BASE: P2[] = [[-6, 1], [-4, 7], [-6, 13], [-1, 4], [-1, 11], [12, 1], [10, 7], [12, 13], [7, 4], [7, 11]];
export function ballPos(t: number, out: P2) {
  const k = (2 * Math.PI) / SP_SPORT;
  out[0] = 3 + 12 * Math.sin(k * t / 7.5 + 0.4) * Math.cos(k * t / 23);
  out[1] = 7 + 5.5 * Math.sin(k * t / 5.1);
}
const bp: P2 = [0, 0];
export function footballPos(role: number, t: number, out: P2) {
  const k = (2 * Math.PI) / SP_SPORT;
  const b = BASE[role % 10];
  ballPos(t, bp);
  out[0] = b[0] + 0.4 * (bp[0] - b[0]) + 1.6 * Math.sin(k * t / 3.1 + role * 1.7);
  out[1] = b[1] + 0.35 * (bp[1] - b[1]) + 1.4 * Math.cos(k * t / 2.6 + role * 2.3);
}

/* ----- the formations ----- */
const SHIELD_C: P2 = [3, 6];
type Poly = P2[];
function shieldPolys(): { out: Poly; letters: Poly[] } {
  const out: Poly = [[-17, 17], [17, 17]];
  for (let i = 0; i <= 6; i++) out.push([17, 17 - (i / 6) * 15]);
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    const a: P2 = [17, 2];
    const c: P2 = [16, -10];
    const e: P2 = [0, -18];
    out.push([(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * e[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * e[1]]);
  }
  for (let i = 13; i >= 0; i--) {
    const t = i / 14;
    out.push([-((1 - t) * (1 - t) * 17 + 2 * (1 - t) * t * 16), (1 - t) * (1 - t) * 2 + 2 * (1 - t) * t * -10 + t * t * -18]);
  }
  for (let i = 5; i >= 0; i--) out.push([-17, 17 - (i / 6) * 15]);
  out.push([-17, 17]);
  // G: an open oval from the upper right, round the left to the lower right, up a short spur, then the bar inwards
  const g: Poly = [];
  const G0 = Math.PI / 4;
  const G1 = 2 * Math.PI - 0.35;
  for (let i = 0; i <= 26; i++) {
    const a = G0 + (i / 26) * (G1 - G0);
    g.push([-6.5 + 4.7 * Math.cos(a), 2.5 + 7 * Math.sin(a)]);
  }
  g.push([-1.9, 2.6], [-5.2, 2.6]);
  // H: two uprights and the crossbar (the bar stops short of the uprights so no two figures share a spot)
  const h1: Poly = [[2, -4.5], [2, 9.5]];
  const h2: Poly = [[11, -4.5], [11, 9.5]];
  const bar: Poly = [[3.1, 2.5], [9.9, 2.5]];
  return { out, letters: [g, h1, h2, bar] };
}
const plen = (p: Poly) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
function sample(p: Poly, k: number, closed: boolean): P2[] {
  const L = plen(p);
  const out: P2[] = [];
  const step = L / (closed ? k : Math.max(1, k - 1));
  let seg = 0;
  let segStart = 0;
  for (let i = 0; i < k; i++) {
    const d = i * step;
    while (seg < p.length - 2 && d > segStart + Math.hypot(p[seg + 1][0] - p[seg][0], p[seg + 1][1] - p[seg][1])) {
      segStart += Math.hypot(p[seg + 1][0] - p[seg][0], p[seg + 1][1] - p[seg][1]);
      seg++;
    }
    const l = Math.hypot(p[seg + 1][0] - p[seg][0], p[seg + 1][1] - p[seg][1]) || 1;
    const f = Math.min(1, (d - segStart) / l);
    out.push([p[seg][0] + (p[seg + 1][0] - p[seg][0]) * f, p[seg][1] + (p[seg + 1][1] - p[seg][1]) * f]);
  }
  return out;
}
/** n points tracing the shield and "GH" (Greenwood Hills), as seen from the south (v up = north = −z on the ground). */
export function shieldPoints(n: number): P2[] {
  const { out, letters } = shieldPolys();
  const nOut = Math.round(n * 0.5);
  const rest = n - nOut;
  const lens = letters.map(plen);
  const tot = lens.reduce((a, b) => a + b, 0);
  const pts: P2[] = sample(out, nOut, true);
  let used = 0;
  letters.forEach((l, i) => {
    const k = i === letters.length - 1 ? rest - used : Math.round((lens[i] / tot) * rest);
    used += k;
    pts.push(...sample(l, Math.max(2, k), false));
  });
  return pts.slice(0, n).map(([u, v]) => [SHIELD_C[0] + u, SHIELD_C[1] - v] as P2);
}
export function rowPoints(n: number): P2[] {
  const cols = n > 100 ? 24 : 15;
  const dx = n > 100 ? 1.95 : 3.0;
  const dz = n > 100 ? 2.4 : 3.3;
  const out: P2[] = [];
  for (let i = 0; i < n; i++) out.push([FIELD[0] + (((i % cols) - (cols - 1) / 2) * dx), -8 + Math.floor(i / cols) * dz]);
  return out;
}

/* ----- the tape ----- */
export const SEG = 8;
export const MAXSEG = 40;
export type Figures = {
  n: number;
  tape: Float32Array;
  cnt: Uint8Array;
  grp: Uint8Array;
  tone: Uint8Array;
  size: Float32Array;
  /** Per bus: [t0, t1, x0, x1, ease(0 out, 1 in)] */
  buses: number[][][];
};

const cache = new Map<number, Figures>();
export function buildFigures(n: number): Figures {
  const hit = cache.get(n);
  if (hit) return hit;
  const r = rng(20261);
  const tape = new Float32Array(n * MAXSEG * SEG);
  const cnt = new Uint8Array(n);
  const grp = new Uint8Array(n);
  const tone = new Uint8Array(n);
  const size = new Float32Array(n);
  const rows = rowPoints(n);
  const shield = shieldPoints(n);
  // random row slot per figure; shield slot by x order so lanes do not cross too much
  const order = Array.from({ length: n }, (_, i) => i).sort(() => r() - 0.5);
  const rowOf = new Array<P2>(n);
  order.forEach((fi, k) => (rowOf[fi] = rows[k]));
  const byX = Array.from({ length: n }, (_, i) => i).sort((a, b) => rowOf[a][0] - rowOf[b][0] || rowOf[a][1] - rowOf[b][1]);
  const sh = shield.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const shieldOf = new Array<P2>(n);
  byX.forEach((fi, k) => (shieldOf[fi] = sh[k]));

  const busBoard = [0, 0, 0, 0];
  const kPer = Math.ceil(n / NB);
  const tmp: P2 = [0, 0];
  const dur = (d: number, t: number, speed = WALK) => Math.max(0.6, d / (speed * Math.max(0.02, secPerMin(Math.min(1105, Math.max(390, t))))));

  for (let i = 0; i < n; i++) {
    const g = r() < 0.13 ? 2 : r() < 0.46 ? 0 : 1;
    grp[i] = g;
    tone[i] = Math.floor(r() * 3);
    size[i] = (g === 2 ? 0.82 : 0.94) + r() * 0.12;
    const b = i % NB;
    const k = Math.floor(i / NB);
    const block = g === 2 ? "kg" : ((q) => (q < 0.56 ? "main" : q < 0.86 ? "west" : "library"))(r());
    const door = (): P2 =>
      block === "main" ? [-12 + (r() - 0.5) * 40, -28.3] : block === "west" ? [-36.4, -22 + r() * 26] : block === "library" ? [34 + r() * 5, -28.3] : [-31.7, 29 + r() * 6];
    let t = 0;
    let x = 0;
    let z = 0;
    let c = 0;
    const base = i * MAXSEG * SEG;
    const put = (t0: number, t1: number, x0: number, z0: number, x1: number, z1: number, kind: number, vis: number) => {
      if (c >= MAXSEG) return;
      tape.set([t0, t1, x0, z0, x1, z1, kind, vis], base + c * SEG);
      c++;
    };
    const hide = (at: number) => {
      put(at, at, x, z, x, z, 0, 0);
      t = at;
    };
    const place = (px: number, pz: number) => {
      x = px;
      z = pz;
    };
    const move = (t0: number, tx: number, tz: number, maxEnd: number, speed = WALK) => {
      const s = Math.max(t, t0);
      const d = Math.hypot(tx - x, tz - z);
      const e = Math.min(maxEnd, s + dur(d, s, speed));
      put(s, Math.max(e, s + 0.4), x, z, tx, tz, 0, 1);
      x = tx;
      z = tz;
      t = Math.max(e, s + 0.4);
    };

    /* arrive by bus */
    const dr: P2 = [BUS_X[b] - 3.6 + (r() - 0.5) * 6, CURB_Z];
    place(dr[0], dr[1]);
    hide(0);
    const tA = BUS_ARRIVE[b] + 1.2 + (k / kPer) * 6;
    place(dr[0], dr[1]);
    move(tA, -4 + r() * 8, 51.4, 9999);
    move(t, -4 + r() * 8, GATE_Z, 9999);
    const gx = -18 + r() * 46;
    const gz = 31 + r() * 8;
    move(t, gx, gz, 9999);
    /* assembly */
    const rp = rowOf[i];
    move(466 + r() * 8, rp[0], rp[1], 484);
    const sp = shieldOf[i];
    move(486 + r() * 3, sp[0], sp[1], 499);
    const d0 = door();
    move(512 + r() * 8, d0[0], d0[1], 542);
    hide(t + 0.05);

    /* break */
    const playgroundSpot = (): P2 => (g === 2 ? [-26 + r() * 9, 30 + r() * 9] : r() < 0.55 ? [-18 + r() * 40, -9 + r() * 32] : [-18 + r() * 46, 31 + r() * 8]);
    place(d0[0], d0[1]);
    const bp0 = playgroundSpot();
    move(616 + r() * 3, bp0[0], bp0[1], 632);
    move(636 + r() * 2, d0[0], d0[1], 647);
    hide(t + 0.05);
    /* lunch */
    const LC: P2[] = [[-10, 35], [6, 36], [22, 35], [-24, 16], [30, 22], [-4, 20]];
    const lc = LC[Math.floor(r() * LC.length)];
    place(d0[0], d0[1]);
    move(686 + r() * 3, lc[0] + (r() - 0.5) * 8, lc[1] + (r() - 0.5) * 6, 700);
    move(706 + r() * 2, d0[0], d0[1], 717);
    hide(t + 0.05);

    /* sport */
    place(d0[0], d0[1]);
    const role = i % 5 === 0 && g !== 2 ? 1 : i % 14 === 1 && g !== 2 ? 2 : 0;
    const tEnd = 806 + r() * 12;
    if (role === 1) {
      const lane = i % 4;
      const p0 = (i * 9.7) % trackLen(lane).total;
      const v = (RUN * SP_SPORT) * (0.85 + lane * 0.05 + r() * 0.12);
      trackPos(lane, p0, tmp);
      move(746 + r() * 6, tmp[0], tmp[1], 760, RUN);
      const t0 = t;
      put(t0, tEnd, p0, lane, v, 0, 2, 1);
      trackPos(lane, p0 + v * (tEnd - t0), tmp);
      place(tmp[0], tmp[1]);
      t = tEnd;
    } else if (role === 2) {
      footballPos(i, 761, tmp);
      move(746 + r() * 6, tmp[0], tmp[1], 761, RUN);
      put(761, tEnd, i, 0, 0, 0, 3, 1);
      footballPos(i, tEnd, tmp);
      place(tmp[0], tmp[1]);
      t = tEnd;
    } else {
      let sx: number;
      let sz: number;
      if (g === 2) {
        sx = -26 + r() * 9;
        sz = 30 + r() * 9;
      } else {
        trackPos(0, r() * trackLen(0).total, tmp);
        const dx = tmp[0] - FIELD[0];
        const dz = tmp[1] - FIELD[1];
        const m = Math.hypot(dx, dz) || 1;
        const off = 4 + r() * 4;
        sx = tmp[0] + (dx / m) * off;
        sz = tmp[1] + (dz / m) * off;
      }
      move(746 + r() * 8, sx, sz, 765);
      t = Math.max(t, tEnd);
    }
    /* home time: Greenwood is a day school, so everyone goes home on the buses */
    move(tEnd, -4 + r() * 8, GATE_Z, 9999);
    const cx2 = BUS_X[b] - 3.6 + (r() - 0.5) * 6;
    move(t, cx2, CURB_Z, 9999);
    const tb = Math.max(t + 0.5, BUS_HOME[b] + 1.5);
    busBoard[b] = Math.max(busBoard[b], tb);
    hide(tb);
    place(x, z);
    cnt[i] = c;
  }

  /* buses: arrive, wait, leave; later come back, wait, leave */
  const buses: number[][][] = BUS_X.map((sx, b) => {
    const arrive = (tArr: number): number => {
      const d = 215 - sx;
      return dur(d, tArr - 6, 42) * 0.6;
    };
    const inDur = Math.min(26, arrive(BUS_ARRIVE[b]));
    const wait1 = BUS_ARRIVE[b] + 9;
    const outDur = 14;
    const homeIn = Math.min(26, arrive(BUS_HOME[b]));
    const wait2 = busBoard[b] + 2;
    return [
      [BUS_ARRIVE[b] - inDur, BUS_ARRIVE[b], 215, sx, 0],
      [wait1, wait1 + outDur, sx, -240, 1],
      [BUS_HOME[b] - homeIn, BUS_HOME[b], 215, sx, 0],
      [wait2, wait2 + outDur, sx, -240, 1],
    ];
  });

  const f: Figures = { n, tape, cnt, grp, tone, size, buses };
  // ramp flags: bit 2 = fades in (previous hidden), bit 4 = fades out (next hidden)
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < cnt[i]; k++) {
      const o = i * MAXSEG * SEG + k * SEG;
      if (tape[o + 7] === 0) continue;
      let fl = 1;
      if (k === 0 || tape[o - SEG + 7] === 0) fl |= 2;
      if (k + 1 >= cnt[i] || tape[o + SEG + 7] === 0) fl |= 4;
      tape[o + 7] = fl;
    }
  }
  cache.set(n, f);
  return f;
}

export type FigState = { x: number; z: number; s: number; moving: number };
const wp: P2 = [0, 0];
export function evalFigure(f: Figures, i: number, t: number, o: FigState) {
  const base = i * MAXSEG * SEG;
  const c = f.cnt[i];
  const T = f.tape;
  let k = c - 1;
  while (k > 0 && T[base + k * SEG] > t) k--;
  const q = base + k * SEG;
  const t0 = T[q];
  const t1 = T[q + 1];
  const kind = T[q + 6];
  const fl = T[q + 7];
  if (t < T[base] || fl === 0) {
    o.s = 0;
    o.moving = 0;
    return;
  }
  let x: number;
  let z: number;
  o.moving = 0;
  if (kind === 2) {
    if (t > t1) {
      trackPos(T[q + 3], T[q + 2] + T[q + 4] * (t1 - t0), wp);
    } else {
      trackPos(T[q + 3], T[q + 2] + T[q + 4] * (t - t0), wp);
      o.moving = 1;
    }
    x = wp[0];
    z = wp[1];
  } else if (kind === 3) {
    footballPos(T[q + 2], Math.min(t, t1), wp);
    x = wp[0];
    z = wp[1];
    if (t <= t1) o.moving = 1;
  } else {
    const u = t >= t1 ? 1 : t <= t0 ? 0 : (t - t0) / (t1 - t0);
    const e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
    x = T[q + 2] + (T[q + 4] - T[q + 2]) * e;
    z = T[q + 3] + (T[q + 5] - T[q + 3]) * e;
    if (u > 0 && u < 1) o.moving = 1;
  }
  let s = 1;
  if (fl & 2 && t < t0 + 0.8) s = Math.min(s, (t - t0) / 0.8);
  if (fl & 4 && t > t1 - 0.8) s = Math.min(s, Math.max(0, (t1 - t) / 0.8));
  o.x = x;
  o.z = z;
  o.s = Math.max(0, s);
}

/** The two staff buses that wait at the gate before and after the school buses. [x parked, leaves, returns] */
export const STAFF: { x: number; out: [number, number]; back: [number, number] }[] = [
  { x: -17, out: [398, 414], back: [900, 916] },
  { x: 15, out: [404, 420], back: [906, 922] },
];
export function staffX(i: number, t: number): number {
  const { x, out, back } = STAFF[i];
  if (t < out[0]) return x;
  if (t < out[1]) {
    const u = (t - out[0]) / (out[1] - out[0]);
    return x - 240 * u * u * u;
  }
  if (t < back[0]) return 999;
  if (t < back[1]) {
    const u = (t - back[0]) / (back[1] - back[0]);
    return x - 240 * Math.pow(1 - u, 3);
  }
  return x;
}

/** Bus x position at time t (or 999 when it is away). */
export function busX(segs: number[][], t: number): number {
  for (const [a, b, x0, x1, ease] of segs) {
    if (t >= a && t <= b) {
      const u = (t - a) / (b - a);
      const e = ease === 0 ? 1 - Math.pow(1 - u, 3) : u * u * u;
      return x0 + (x1 - x0) * e;
    }
    if (t > b && t < b + 0.001) return x1;
  }
  // parked between an arrival and its departure
  if (t > segs[0][1] && t < segs[1][0]) return segs[0][3];
  if (t > segs[2][1] && t < segs[3][0]) return segs[2][3];
  return 999;
}
