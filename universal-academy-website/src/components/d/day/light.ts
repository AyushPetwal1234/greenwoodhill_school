import * as THREE from "three";

const V = THREE.Vector3;
type K = { t: number; sun: [number, number, number]; sunCol: string; sunI: number; sky: string; ground: string; hemiI: number; fog: string; top: string; hor: string; glow: string; night: number; exposure: number };
const RAW: K[] = [
  { t: 390, sun: [200, 20, 110], sunCol: "#FFB68A", sunI: 1.8, sky: "#9FB2D6", ground: "#4A5063", hemiI: 0.8, fog: "#A9B7CE", top: "#33507F", hor: "#F2BE9C", glow: "#FFB48A", night: 0.5, exposure: 1.1 },
  { t: 435, sun: [170, 78, 120], sunCol: "#FFC48C", sunI: 4.0, sky: "#D9E6EE", ground: "#7F7A5E", hemiI: 1.1, fog: "#C9D8E1", top: "#5F91C2", hor: "#EFDCC8", glow: "#FFC38D", night: 0, exposure: 1.08 },
  { t: 570, sun: [90, 140, 100], sunCol: "#FFF2DC", sunI: 4.4, sky: "#E2EEF5", ground: "#86956A", hemiI: 1.25, fog: "#CADBE6", top: "#4D84BE", hor: "#D5E6EF", glow: "#FFFFFF", night: 0, exposure: 0.98 },
  { t: 780, sun: [20, 170, 80], sunCol: "#FFF6E6", sunI: 4.4, sky: "#E2EEF5", ground: "#86956A", hemiI: 1.25, fog: "#CADBE6", top: "#4D84BE", hor: "#D5E6EF", glow: "#FFFFFF", night: 0, exposure: 0.98 },
  { t: 930, sun: [-70, 120, 80], sunCol: "#FFE6C4", sunI: 4.2, sky: "#E4EBF0", ground: "#8A9166", hemiI: 1.2, fog: "#D3DCE2", top: "#5589BE", hor: "#E6DDCB", glow: "#FFE2B8", night: 0, exposure: 0.98 },
  { t: 1010, sun: [-160, 52, 70], sunCol: "#FF9F6C", sunI: 3.5, sky: "#D6C3DA", ground: "#5D6683", hemiI: 1.1, fog: "#C7B9CC", top: "#3D4E82", hor: "#F2B48F", glow: "#FFA474", night: 0.05, exposure: 1.08 },
  { t: 1065, sun: [-170, 16, 60], sunCol: "#FF7A55", sunI: 1.9, sky: "#8F86B5", ground: "#3E4468", hemiI: 0.8, fog: "#8E86A8", top: "#1F2B5E", hor: "#F28A63", glow: "#FF8A5E", night: 0.55, exposure: 1.1 },
  { t: 1110, sun: [-120, 36, 40], sunCol: "#8FA6E8", sunI: 0.9, sky: "#4B5C93", ground: "#20263F", hemiI: 0.62, fog: "#1E2848", top: "#0A1030", hor: "#2E3B70", glow: "#6E86D0", night: 1, exposure: 1.2 },
];
const KEYS = RAW.map((k) => ({
  ...k,
  sunV: new V(...k.sun),
  sunC: new THREE.Color(k.sunCol),
  skyC: new THREE.Color(k.sky),
  gC: new THREE.Color(k.ground),
  fogC: new THREE.Color(k.fog),
  topC: new THREE.Color(k.top),
  horC: new THREE.Color(k.hor),
  glowC: new THREE.Color(k.glow),
}));

export const LIGHT = {
  sun: new V(),
  sunCol: new THREE.Color(),
  sunI: 1,
  sky: new THREE.Color(),
  ground: new THREE.Color(),
  hemiI: 1,
  fog: new THREE.Color(),
  top: new THREE.Color(),
  hor: new THREE.Color(),
  glow: new THREE.Color(),
  night: 0,
  exposure: 1.08,
};

export function lightAt(t: number) {
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const u = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
  const w = u * u * (3 - 2 * u);
  const L = LIGHT;
  L.sun.lerpVectors(a.sunV, b.sunV, w);
  L.sunCol.lerpColors(a.sunC, b.sunC, w);
  L.sunI = a.sunI + (b.sunI - a.sunI) * w;
  L.sky.lerpColors(a.skyC, b.skyC, w);
  L.ground.lerpColors(a.gC, b.gC, w);
  L.hemiI = a.hemiI + (b.hemiI - a.hemiI) * w;
  L.fog.lerpColors(a.fogC, b.fogC, w);
  L.top.lerpColors(a.topC, b.topC, w);
  L.hor.lerpColors(a.horC, b.horC, w);
  L.glow.lerpColors(a.glowC, b.glowC, w);
  L.night = a.night + (b.night - a.night) * w;
  L.exposure = a.exposure + (b.exposure - a.exposure) * w;
}

const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** Window glow level (0..1) for main, west, library, kindergarten at time t. Lessons end at 1:45; at dusk a few lights come on. */
export function windowLevels(t: number, out: Float32Array) {
  out[0] = ramp(t, 505, 540) * (1 - ramp(t, 826, 880) * 0.85) + ramp(t, 1035, 1100) * 0.55;
  out[1] = ramp(t, 512, 545) * (1 - ramp(t, 822, 880) * 0.85) + ramp(t, 1045, 1105) * 0.45;
  out[2] = Math.max(ramp(t, 520, 550) * (1 - ramp(t, 826, 866)), ramp(t, 1040, 1100) * 0.4);
  out[3] = ramp(t, 505, 535) * (1 - ramp(t, 812, 850)) + ramp(t, 1060, 1100) * 0.18;
}
/** Roof pulse for the block that is "in class" (main, west, library). */
export function pulseLevels(t: number, out: Float32Array) {
  out[0] = out[1] = out[2] = 0;
  if (t < 540 || t > 745 || (t > 613 && t < 647) || (t > 683 && t < 717)) return;
  const idx = Math.floor((t - 510) / 36) % 5;
  const id = [0, 1, 2, 0, 1][idx];
  const f = ((t - 510) / 36) % 1;
  out[id] = Math.min(1, f * 6, (1 - f) * 6);
}
