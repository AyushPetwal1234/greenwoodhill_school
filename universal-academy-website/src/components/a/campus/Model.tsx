"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { rng } from "../hooks";
import { aoTexture, facadeAtlas, fieldTexture, flagTexture, greenSignTexture, signTexture, type FacadeStyle } from "./textures";

/*
 * A stylised campus at Mothrowala and the Doon hills, built entirely in code (no model or texture downloads).
 * Everything static is data at module scope and drawn through a few InstancedMeshes, so the whole
 * scene costs ~20 draw calls plus ~9 in the shadow pass.
 */

const FLOOR = 3.4;
const H3 = FLOOR * 3;
const WALL = { x0: -52, x1: 52, z0: -44, z1: 44 };

type V3 = [number, number, number];
/** One instance: position, scale, optional yaw (r) or full euler (e), optional colour. */
type Inst = { p: V3; s: V3; r?: number; e?: V3; c?: string };

/* ------------------------------------------------------------------ */
/* Layout                                                               */
/* ------------------------------------------------------------------ */

/** Mothrowala Road, side lanes and the town grid: [x, z, w, d]. */
const ROADS: [number, number, number, number][] = [
  [0, 52, 1100, 9],
  [-66, 0, 8, 1100],
  [124, 0, 7, 1100],
  [0, -118, 1100, 6],
  [-172, 0, 6, 1100],
  [0, 168, 1100, 6],
  [236, 0, 6, 1100],
];
const inCampus = (x: number, z: number, pad = 6) => x > WALL.x0 - pad && x < WALL.x1 + pad && z > WALL.z0 - pad && z < WALL.z1 + pad;
const onRoad = (x: number, z: number, pad = 2) => ROADS.some(([rx, rz, w, d]) => Math.abs(x - rx) < w / 2 + pad && Math.abs(z - rz) < d / 2 + pad);

type BlockDef = { id: string; pos: V3; size: V3; floors: number; style: FacadeStyle; seed: number; tanks: number; parapet: string; rail?: boolean };
const BLOCKS: BlockDef[] = [
  { id: "main", pos: [-12, 0, -34], size: [50, H3, 12], floors: 3, style: "brick", seed: 2, tanks: 4, parapet: "#F1ECE2", rail: true },
  { id: "west", pos: [-42, 0, -9], size: [12, H3, 38], floors: 3, style: "brick", seed: 5, tanks: 2, parapet: "#F1ECE2", rail: true },
  { id: "library", pos: [30, 0, -34], size: [20, H3, 12], floors: 3, style: "brick", seed: 9, tanks: 2, parapet: "#F1ECE2", rail: true },
  { id: "hall", pos: [44, 0, 2], size: [9, 7.5, 32], floors: 1, style: "hall", seed: 31, tanks: 0, parapet: "#E6DCC8" },
  { id: "kg", pos: [-40, 0, 32], size: [16, 4.6, 12], floors: 1, style: "kg", seed: 41, tanks: 1, parapet: "#F2C14E" },
];

/* ------------------------------------------------------------------ */
/* Hills                                                                */
/* ------------------------------------------------------------------ */

const HILL_DEFS = [
  { r: 270, base: 6, amp: 30, col: "#4C7A52", seed: 3 },
  { r: 360, base: 14, amp: 58, col: "#5E8774", seed: 5 },
  { r: 470, base: 26, amp: 102, col: "#7E9DA6", seed: 8 },
  { r: 620, base: 40, amp: 178, col: "#A8BDC8", seed: 13 },
];
const HN = 120;
const HILL_PEAKS = HILL_DEFS.map((d) => {
  const r = rng(d.seed);
  const ph = r() * 10;
  const peaks: number[] = [];
  for (let i = 0; i < HN; i++) {
    const a = (i / HN) * Math.PI * 2;
    const north = Math.max(0, -Math.sin(a)); // the Mussoorie ridge lies to the north (−z)
    const n = 0.55 * Math.sin(a * 3 + ph) + 0.3 * Math.sin(a * 7 + ph * 2) + 0.15 * Math.sin(a * 17 + ph * 3) + (r() - 0.5) * 0.35;
    peaks.push(Math.max(4, d.base + d.amp * (0.35 + 0.65 * north) * (0.6 + 0.4 * n)));
  }
  return peaks;
});
function ringHeight(ring: number, a: number) {
  const f = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * HN;
  const i = Math.floor(f) % HN;
  const w = f - Math.floor(f);
  return HILL_PEAKS[ring][i] * (1 - w) + HILL_PEAKS[ring][(i + 1) % HN] * w;
}
/** All four ridge layers merged into one vertex-coloured, flat-shaded geometry (one draw call). */
function buildHills() {
  const pos: number[] = [];
  const col: number[] = [];
  const P = (a: number, rad: number, y: number) => [Math.cos(a) * rad, y, Math.sin(a) * rad];
  HILL_DEFS.forEach((d, ring) => {
    const base = new THREE.Color(d.col);
    const foot = base.clone().multiplyScalar(0.8).toArray();
    const top = base.clone().lerp(new THREE.Color("#D3DEE2"), 0.18).toArray();
    const back = base.clone().multiplyScalar(0.92).toArray();
    for (let i = 0; i < HN; i++) {
      const a0 = (i / HN) * Math.PI * 2;
      const a1 = ((i + 1) / HN) * Math.PI * 2;
      const h0 = HILL_PEAKS[ring][i];
      const h1 = HILL_PEAKS[ring][(i + 1) % HN];
      const f0 = P(a0, d.r - 45, -1);
      const f1 = P(a1, d.r - 45, -1);
      const t0 = P(a0 + 0.004, d.r + (i % 2 ? 3 : -2), h0);
      const t1 = P(a1 + 0.004, d.r + ((i + 1) % 2 ? 3 : -2), h1);
      const b0 = P(a0, d.r + 70, h0 * 0.35);
      const b1 = P(a1, d.r + 70, h1 * 0.35);
      pos.push(...f0, ...t0, ...f1, ...f1, ...t0, ...t1, ...t0, ...b0, ...t1, ...t1, ...b0, ...b1);
      col.push(...foot, ...top, ...foot, ...foot, ...top, ...top, ...top, ...back, ...top, ...top, ...back, ...back);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ */
/* Town, trees                                                          */
/* ------------------------------------------------------------------ */

const WALLS_PAL = ["#F3E7D3", "#EEDCC8", "#F6EFE4", "#DCE7E3", "#F2E2BC", "#EBD2C6", "#D8E3D2", "#CFDFE3", "#F6DACB", "#E6E1EE", "#F0D7A8", "#DDEBE0"];
const PITCH_PAL = ["#B5543A", "#A64835", "#C46A44", "#B5543A", "#2F7A76", "#3E8A84", "#56616C", "#4A5560"];
const FLAT_PAL = ["#DAD4C8", "#CFC9BD", "#E3DED3", "#C9C2B5"];
const FARM_PAL = ["#8FAE63", "#9FB86C", "#B7B576", "#7FA05A", "#A8BF7A", "#C3B77E"];

type Town = { boxes: Inst[]; pitched: Inst[]; tanks: Inst[]; ao: Inst[]; farms: Inst[]; placed: { x: number; z: number; rad: number }[] };
function buildTown(count: number): Town {
  const r = rng(23);
  const t: Town = { boxes: [], pitched: [], tanks: [], ao: [], farms: [], placed: [] };
  let houses = 0;
  let tries = 0;
  while (houses < count && tries++ < 6000) {
    const a = r() * Math.PI * 2;
    const d = 64 + Math.pow(r(), 0.8) * 230;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const w = 6 + r() * 8;
    const dd = 6 + r() * 7;
    const rad = Math.max(w, dd) * 0.62;
    if (inCampus(x, z, 12) || onRoad(x, z, rad)) continue;
    if (d < 100 && r() < 0.6) continue; // thinner near the campus so it reads as the hero
    if (z < -150 && r() < 0.6) continue; // forest belt towards the hills
    if (t.placed.some((p) => Math.hypot(p.x - x, p.z - z) < p.rad + rad)) continue;
    t.placed.push({ x, z, rad });
    houses++;
    const floors = r() < 0.42 ? 1 : r() < 0.72 ? 2 : r() < 0.92 ? 3 : 4;
    const h = floors * 3.1;
    const ry = Math.round(r() * 3) * (Math.PI / 2) + (r() - 0.5) * 0.12;
    t.boxes.push({ p: [x, h / 2, z], s: [w, h, dd], r: ry, c: WALLS_PAL[Math.floor(r() * WALLS_PAL.length)] });
    t.ao.push({ p: [x, 0.04, z], s: [w * 1.9, 1, dd * 1.9], r: ry });
    if (floors <= 2 && r() < 0.45) {
      t.pitched.push({ p: [x, h, z], s: [w + 0.9, 2.4 + r() * 1.4, dd + 0.9], r: ry, c: PITCH_PAL[Math.floor(r() * PITCH_PAL.length)] });
    } else {
      t.boxes.push({ p: [x, h + 0.25, z], s: [w + 0.4, 0.5, dd + 0.4], r: ry, c: FLAT_PAL[Math.floor(r() * FLAT_PAL.length)] });
      if (r() < 0.6) {
        const ox = (r() - 0.5) * w * 0.5;
        const oz = (r() - 0.5) * dd * 0.5;
        t.tanks.push({ p: [x + Math.cos(ry) * ox + Math.sin(ry) * oz, h + 1.25, z - Math.sin(ry) * ox + Math.cos(ry) * oz], s: [0.85, 1.5, 0.85], c: "#1E2224" });
      }
    }
  }
  // farmland on the valley floor beyond the town
  tries = 0;
  while (t.farms.length < count / 6 && tries++ < 2000) {
    const a = r() * Math.PI * 2;
    const d = 215 + r() * 120;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (z < -120) continue;
    t.farms.push({ p: [x, 0.015, z], s: [20 + r() * 26, 1, 14 + r() * 22], r: r() * Math.PI, c: FARM_PAL[Math.floor(r() * FARM_PAL.length)] });
  }
  return t;
}

const TONES = [
  ["#2F5E3A", "#356A40", "#2B5535"],
  ["#4A8443", "#55904A", "#4F8A47"],
  ["#7AA957", "#8DB665", "#6E9F4F"],
];
function buildTrees(outside: number, town: Town) {
  const r = rng(11);
  const canopy: Inst[] = [];
  const trunk: Inst[] = [];
  const add = (x: number, z: number, scale = 1) => {
    const tone = TONES[r() < 0.35 ? 0 : r() < 0.75 ? 1 : 2];
    const size = r() < 0.25 ? 0.7 : r() < 0.8 ? 1 : 1.4;
    const s = scale * size * (0.85 + r() * 0.35);
    const k = s * 2.6;
    canopy.push({ p: [x, 2.4 * s + k * 0.8, z], s: [k, k * (1.05 + r() * 0.25), k], r: r() * 6, c: tone[Math.floor(r() * 3)] });
    trunk.push({ p: [x, 1.4 * s, z], s: [0.3 * s, s * 2.8, 0.3 * s], c: "#5A4636" });
  };
  for (let x = -46; x <= 46; x += 6.5 + r() * 3) if (Math.abs(x) > 8) add(x, 40 + r() * 1.5, 1.05);
  for (let z = -10; z <= 38; z += 7 + r() * 3) add(48.5, z + 0.5, 0.9);
  for (let z = 16; z <= 38; z += 6.5) add(-49, z, 0.9);
  [
    [21, -22, 1.4],
    [42, -30, 1.2],
    [46, -38, 1.1],
    [-30, 18, 1.1],
    [-24, 40, 0.9],
    [-49, -40, 1.1],
  ].forEach(([x, z, s]) => add(x, z, s));
  let n = 0;
  let tries = 0;
  while (n < outside && tries++ < 8000) {
    const a = r() * Math.PI * 2;
    const d = 58 + Math.pow(r(), 0.85) * 175;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (inCampus(x, z) || onRoad(x, z, 2)) continue;
    if (town.placed.some((p) => Math.hypot(p.x - x, p.z - z) < p.rad + 2)) continue;
    add(x, z, 0.9 + r() * 0.5);
    n++;
  }
  return { canopy, trunk };
}

function buildConifers(count: number) {
  const r = rng(41);
  const out: Inst[] = [];
  const cols = ["#2A5034", "#305A3A", "#24472F", "#3A6644", "#2E553B"];
  let tries = 0;
  while (out.length < count && tries++ < 9000) {
    const a = r() * Math.PI * 2;
    if (r() > 0.2 + 0.8 * Math.max(0, -Math.sin(a))) continue; // mostly on the northern foothills
    const rr = 190 + r() * 78;
    const x = Math.cos(a) * rr;
    const z = Math.sin(a) * rr;
    if (onRoad(x, z, 2)) continue;
    const y = rr <= 225 ? 0 : THREE.MathUtils.lerp(-1, ringHeight(0, a), (rr - 225) / 45) - 0.8;
    const s = 0.8 + r() * 0.7;
    out.push({ p: [x, y, z], s: [2.3 * s, 7.5 * s, 2.3 * s], r: r() * 6, c: cols[Math.floor(r() * cols.length)] });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Campus detail as instance lists                                      */
/* ------------------------------------------------------------------ */

function buildCampus() {
  const box: Inst[] = [];
  const cyl: Inst[] = [];
  const plane: Inst[] = [];
  const ao: Inst[] = [];
  const B = (p: V3, s: V3, c: string, r = 0, e?: V3) => box.push({ p, s, c, r, e });
  const C = (p: V3, s: V3, c: string, e?: V3) => cyl.push({ p, s, c, e });
  const PL = (x: number, z: number, w: number, d: number, c: string, y = 0.03) => plane.push({ p: [x, y, z], s: [w, 1, d], c });
  const A = (x: number, z: number, w: number, d: number) => ao.push({ p: [x, 0.05, z], s: [w, 1, d] });

  // ground layers
  PL(0, 0, 1800, 1800, "#7E9E5E", -0.05);
  ROADS.forEach(([x, z, w, d], i) => PL(x, z, w, d, i === 0 ? "#6E6D68" : "#8A877D", 0.01 + i * 0.001));
  PL(0, 0, WALL.x1 - WALL.x0, WALL.z1 - WALL.z0, "#CBC1A8", 0.02);
  [
    [-33.5, -9, 3.4, 34],
    [5, -20.6, 34, 2.4],
    [30, -24.4, 18, 2],
    [-30, 30, 5, 18],
    [-25.5, 36, 8, 8],
  ].forEach(([x, z, w, d]) => PL(x, z, w, d, "#7FA65E", 0.035));

  // blocks: parapets, tanks, roof railings, contact shadows
  BLOCKS.forEach((b) => {
    const [x, , z] = b.pos;
    const [w, h, d] = b.size;
    const pw = 0.35;
    const ph = 1.1;
    const y = h + ph / 2;
    B([x, y, z + d / 2 - pw / 2], [w, ph, pw], b.parapet);
    B([x, y, z - d / 2 + pw / 2], [w, ph, pw], b.parapet);
    B([x + w / 2 - pw / 2, y, z], [pw, ph, d], b.parapet);
    B([x - w / 2 + pw / 2, y, z], [pw, ph, d], b.parapet);
    for (let i = 0; i < b.tanks; i++) C([x - w / 2 + 3 + i * 4.2, h + 1, z - d / 2 + 2.6], [0.9, 1.8, 0.9], "#1E2224");
    A(x, z, w * 1.25 + 4, d * 1.25 + 4);
    if (b.rail) {
      const ry = h + ph + 0.55;
      for (let px = -w / 2; px <= w / 2 + 0.01; px += 1.6) {
        B([x + px, ry, z + d / 2 - 0.2], [0.08, 1.1, 0.08], "#F4F1EA");
        B([x + px, ry, z - d / 2 + 0.2], [0.08, 1.1, 0.08], "#F4F1EA");
      }
      for (let pz = -d / 2; pz <= d / 2 + 0.01; pz += 1.6) {
        B([x + w / 2 - 0.2, ry, z + pz], [0.08, 1.1, 0.08], "#F4F1EA");
        B([x - w / 2 + 0.2, ry, z + pz], [0.08, 1.1, 0.08], "#F4F1EA");
      }
      B([x, ry + 0.55, z + d / 2 - 0.2], [w, 0.1, 0.1], "#F4F1EA");
      B([x, ry + 0.55, z - d / 2 + 0.2], [w, 0.1, 0.1], "#F4F1EA");
      B([x + w / 2 - 0.2, ry + 0.55, z], [0.1, 0.1, d], "#F4F1EA");
      B([x - w / 2 + 0.2, ry + 0.55, z], [0.1, 0.1, d], "#F4F1EA");
    }
  });

  // assembly platform, portico and the green signboard's backing on the main block
  B([-14, 0.6, -25.5], [36, 1.2, 5], "#EAE6DD");
  [-16.2, -13.4, -10.6, -7.8].forEach((x) => B([x, 4.8, -24.6], [0.7, 7.2, 0.7], "#F4F0E6"));
  B([-12, 8.6, -26.2], [10.4, 0.55, 4], "#F4F0E6");
  B([-12, 9.35, -24.25], [10.8, 1, 0.35], "#EAE3D4");
  B([-12, H3 + 2.1, -27.95], [13.4, 2.5, 0.3], "#0B5432");
  // canopy between the blocks, flower beds, hedges
  B([16.5, 6.5, -32], [7, 0.3, 12], "#2C3236", 0, [0.12, 0, 0]);
  B([26, 0.45, -26.5], [14, 0.9, 1.6], "#D9772E");
  B([-42, 0.45, 11.5], [10, 0.9, 1.6], "#C9573A");
  [-22, -10, 14, 26].forEach((x) => B([x, 0.45, -16.6], [9, 0.9, 0.9], "#3E7445"));

  // hall: stage platform, canopy, poles, sports-day tents
  B([37.5, 0.75, 2], [4, 1.5, 16], "#EDE6D8");
  B([37, 6, 2], [6.5, 0.25, 18], "#F7F5EF", 0, [0, 0, 0.18]);
  [-7, 7].forEach((dz) => C([34.2, 2.7, 2 + dz], [0.14, 5.4, 0.14], "#D8D2C4"));
  [-14, 18].forEach((tz) => {
    B([32, 3, tz], [4, 0.2, 9], "#F4F4F0");
    B([32, 1.5, tz], [3.6, 3, 8.6], "#E9E9E3");
  });

  // kindergarten play area
  B([-24, 0.9, 37], [1.6, 1.8, 1.6], "#F2C14E");
  B([-27, 0.6, 34], [2.6, 1.2, 1.2], "#EF6136");
  B([-28.5, 0.5, 38], [1.2, 1, 1.2], "#4E8FD1");
  B([-23, 1.3, 34], [0.6, 2.6, 0.6], "#3BAA6E");

  // boundary wall with white pillars, and the gate
  const { x0, x1, z0, z1 } = WALL;
  const wc = "#8E3A2E";
  B([(x0 + x1) / 2, 1.2, z0], [x1 - x0, 2.4, 0.5], wc);
  B([x0, 1.2, 0], [0.5, 2.4, z1 - z0], wc);
  B([x1, 1.2, 0], [0.5, 2.4, z1 - z0], wc);
  B([(x0 - 6) / 2, 1.2, z1], [-6 - x0, 2.4, 0.5], wc);
  B([(x1 + 6) / 2, 1.2, z1], [x1 - 6, 2.4, 0.5], wc);
  for (let x = x0; x <= x1; x += 6.5) {
    B([x, 1.4, z0], [0.8, 2.8, 0.8], "#EFE9DE");
    if (Math.abs(x) > 6) B([x, 1.4, z1], [0.8, 2.8, 0.8], "#EFE9DE");
  }
  for (let z = z0; z <= z1; z += 6.5) {
    B([x0, 1.4, z], [0.8, 2.8, 0.8], "#EFE9DE");
    B([x1, 1.4, z], [0.8, 2.8, 0.8], "#EFE9DE");
  }
  B([-6, 2.8, z1], [1.6, 5.6, 1.6], "#F1ECE2");
  B([6, 2.8, z1], [1.6, 5.6, 1.6], "#F1ECE2");
  B([0, 5.9, z1], [13.6, 1.6, 1.2], wc);
  B([-4.6, 1.3, z1 - 2.2], [4.8, 2.4, 0.15], "#1F5E3E", 1.1);
  B([4.6, 1.3, z1 - 2.2], [4.8, 2.4, 0.15], "#1F5E3E", -1.1);

  // flagpole
  B([8, 0.35, -19.5], [1.6, 0.7, 1.6], "#EDE7DB");
  C([8, 6.8, -19.5], [0.11, 13, 0.11], "#F2F2F0");

  // two school buses waiting on Mothrowala Road
  [-17, 15].forEach((bx) => {
    const bz = 49.6;
    B([bx, 1.9, bz], [10.5, 2.9, 2.6], "#F2B632");
    B([bx, 3.4, bz], [10.3, 0.15, 2.5], "#F7F2E4");
    B([bx - 0.4, 2.45, bz + 1.31], [9, 0.9, 0.05], "#2F3E48");
    B([bx - 0.4, 2.45, bz - 1.31], [9, 0.9, 0.05], "#2F3E48");
    B([bx, 1.35, bz + 1.31], [10.5, 0.22, 0.05], "#0E6B3F");
    B([bx, 1.35, bz - 1.31], [10.5, 0.22, 0.05], "#0E6B3F");
    [-3.4, 3.4].forEach((wx) => [-1.25, 1.25].forEach((wz) => C([bx + wx, 0.55, bz + wz], [0.55, 0.4, 0.55], "#1D1F21", [Math.PI / 2, 0, 0])));
    A(bx, bz, 13, 4.6);
  });

  return { box, cyl, plane, ao };
}

/* ------------------------------------------------------------------ */
/* Shared geometry / materials                                          */
/* ------------------------------------------------------------------ */

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  ico: new THREE.IcosahedronGeometry(1, 0),
  cone: new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
  prism: (() => {
    // gable roof: 1×1 base at y=0, ridge along x at y=1
    const v = [
      -0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, -0.5, 1, 0, 0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 1, 0, 0.5, 0, -0.5, -0.5, 1, 0, 0.5, 1, 0, -0.5, 0, -0.5, -0.5, 0, 0.5, -0.5,
      1, 0, 0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 1, 0,
    ];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  })(),
};
const MAT = {
  solid: new THREE.MeshStandardMaterial({ roughness: 0.88 }),
  ground: new THREE.MeshStandardMaterial({ roughness: 1 }),
  roof: new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true, side: THREE.DoubleSide }),
  leaf: new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }),
  hills: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide }),
};

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpC = new THREE.Color();

function Instanced({ data, geometry, material, cast = false, receive = true }: { data: Inst[]; geometry: THREE.BufferGeometry; material: THREE.Material; cast?: boolean; receive?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    data.forEach((d, i) => {
      tmpQ.setFromEuler(d.e ? tmpE.set(d.e[0], d.e[1] + (d.r ?? 0), d.e[2]) : tmpE.set(0, d.r ?? 0, 0));
      tmpM.compose(tmpP.set(...d.p), tmpQ, tmpS.set(...d.s));
      mesh.setMatrixAt(i, tmpM);
      mesh.setColorAt(i, tmpC.set(d.c ?? "#ffffff"));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [data]);
  return <instancedMesh ref={ref} args={[geometry, material, data.length]} castShadow={cast} receiveShadow={receive} />;
}

/** One draw call per building: a box whose faces sample the front / side / roof regions of its atlas. */
function BlockMesh({ b }: { b: BlockDef }) {
  const { geo, mat } = useMemo(() => {
    const [w, h, d] = b.size;
    const { tex, split } = facadeAtlas(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(d / 4)), b.floors, b.style, b.seed);
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    // face order: +x, -x, +y, -y, +z, -z (4 vertices each); sides → side facade, top/bottom → roof colour, front/back → front facade
    for (let f = 0; f < 6; f++) {
      const [u0, u1] = f < 2 ? [split[0], split[1]] : f < 4 ? [split[1] + 0.002, 0.999] : [0, split[0]];
      for (let v = 0; v < 4; v++) {
        const i = f * 4 + v;
        uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
        if (f === 2 || f === 3) uv.setY(i, 0.5);
      }
    }
    uv.needsUpdate = true;
    g.clearGroups();
    g.translate(0, h / 2, 0);
    return { geo: g, mat: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }) };
  }, [b]);
  return <mesh geometry={geo} material={mat} position={b.pos} castShadow receiveShadow />;
}

export function Campus({ lite = false }: { lite?: boolean }) {
  const d = useMemo(() => {
    const town = buildTown(lite ? 150 : 300);
    const trees = buildTrees(lite ? 380 : 760, town);
    const campus = buildCampus();
    return {
      box: [...campus.box, ...town.boxes],
      cyl: [...campus.cyl, ...town.tanks, ...trees.trunk],
      plane: [...campus.plane, ...town.farms],
      ao: [...campus.ao, ...town.ao],
      pitched: town.pitched,
      canopy: trees.canopy,
      conifers: buildConifers(lite ? 300 : 620),
      hills: buildHills(),
      aoMat: new THREE.MeshBasicMaterial({ map: aoTexture(), transparent: true, depthWrite: false, opacity: 0.5, toneMapped: false }),
      field: fieldTexture(),
      sign: signTexture(),
      gsign: greenSignTexture(),
      flag: flagTexture(),
    };
  }, [lite]);

  return (
    <group>
      <Instanced data={d.plane} geometry={GEO.plane} material={MAT.ground} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, 0.04, 7]} receiveShadow>
        <planeGeometry args={[60, 44]} />
        <meshStandardMaterial map={d.field} roughness={1} />
      </mesh>
      <Instanced data={d.ao} geometry={GEO.plane} material={d.aoMat} receive={false} />

      {BLOCKS.map((b) => (
        <BlockMesh key={b.id} b={b} />
      ))}
      <Instanced data={d.box} geometry={GEO.box} material={MAT.solid} cast />
      <Instanced data={d.cyl} geometry={GEO.cyl} material={MAT.solid} cast />
      <Instanced data={d.pitched} geometry={GEO.prism} material={MAT.roof} cast />

      {/* signs: green board on the main block, the school sign on the library block and the gate */}
      <mesh position={[-12, H3 + 2.1, -27.78]}>
        <planeGeometry args={[13, 2.27]} />
        <meshBasicMaterial map={d.gsign} toneMapped={false} />
      </mesh>
      <mesh position={[30, H3 + 1.6, -27.7]}>
        <planeGeometry args={[9, 2.25]} />
        <meshBasicMaterial map={d.sign} toneMapped={false} />
      </mesh>
      <mesh position={[0, 5.9, WALL.z1 + 0.62]}>
        <planeGeometry args={[9, 1.2]} />
        <meshBasicMaterial map={d.sign} toneMapped={false} />
      </mesh>
      <mesh position={[9.45, 12.2, -19.5]} rotation={[0, -0.25, 0]}>
        <planeGeometry args={[2.7, 1.8]} />
        <meshStandardMaterial map={d.flag} side={THREE.DoubleSide} roughness={0.8} />
      </mesh>

      <Instanced data={d.canopy} geometry={GEO.ico} material={MAT.leaf} cast />
      <Instanced data={d.conifers} geometry={GEO.cone} material={MAT.leaf} receive={false} />
      <mesh geometry={d.hills} material={MAT.hills} />
    </group>
  );
}
