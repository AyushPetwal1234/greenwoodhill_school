/**
 * Map colours, derived from the --r2-* skin variables so /d and /e each get their own tint.
 * Pure functions with no browser APIs, so the build-time poster script and the live map share one palette.
 */
export type Skin = { bg: string; surface: string; ink: string; muted: string; line: string; accent: string; accent2: string };

export type Palette = {
  dark: boolean;
  land: string;
  landDeep: string;
  residential: string;
  built: string;
  park: string;
  wood: string;
  farm: string;
  water: string;
  waterEdge: string;
  roadMinor: string;
  roadMinorCase: string;
  roadMajor: string;
  roadMajorCase: string;
  roadTrunk: string;
  roadTrunkCase: string;
  rail: string;
  building: string;
  label: string;
  labelSoft: string;
  labelWater: string;
  halo: string;
  ink: string;
  paper: string;
  accent: string;
  accent2: string;
};

type RGB = [number, number, number];

export function parseColor(input: string): RGB | null {
  const s = input.trim().toLowerCase();
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split("").map((c) => c + c).join("");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  m = /^rgba?\(([^)]+)\)$/.exec(s);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (p.length >= 3 && p.slice(0, 3).every((n) => Number.isFinite(n))) return [p[0], p[1], p[2]];
  }
  return null;
}

const hex = (c: RGB) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");

/** Mix colour `a` into `b`: t = 0 gives b, t = 1 gives a (like color-mix(in srgb, a t%, b)). */
export function mix(a: string, b: string, t: number): string {
  const x = parseColor(a) ?? [128, 128, 128];
  const y = parseColor(b) ?? [128, 128, 128];
  return hex([0, 1, 2].map((i) => y[i] + (x[i] - y[i]) * t) as RGB);
}

export const luma = (c: string) => {
  const p = parseColor(c) ?? [255, 255, 255];
  return (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) / 255;
};

/** The skins the posters are made for. Values are what /d and /e set on --r2-* (see d.css and e.css). */
export const SKINS: Record<string, Skin> = {
  "d-light": { bg: "#fffdf7", surface: "#fffdf7", ink: "#12281e", muted: "#586a5f", line: "#e8e0cd", accent: "#007046", accent2: "#fd4c0e" },
  "e-light": { bg: "#ffffff", surface: "#fbfaf6", ink: "#3a3a3a", muted: "#66706a", line: "#e8e4d9", accent: "#007046", accent2: "#fd4c0e" },
  "d-dark": { bg: "#0c3a2a", surface: "#0c3a2a", ink: "#ffffff", muted: "#d4e5db", line: "#2a5a47", accent: "#8fd3a8", accent2: "#fd4c0e" },
  "e-dark": { bg: "#00573a", surface: "#00573a", ink: "#ffffff", muted: "#d9ebe2", line: "#2a7a5c", accent: "#9fe0bb", accent2: "#fd4c0e" },
};

export function makePalette(s: Skin): Palette {
  const dark = luma(s.bg) < 0.4;
  if (!dark) {
    const paper = mix(s.accent, mix("#ecdfc2", s.bg, 0.5), 0.012);
    const water = mix("#8dbfd6", paper, 0.62);
    return {
      dark,
      land: paper,
      landDeep: mix(s.ink, paper, 0.06),
      residential: mix("#e2cfa6", paper, 0.22),
      built: mix("#d9c9a4", paper, 0.28),
      park: mix("#79b07f", paper, 0.55),
      wood: mix("#5f9c6c", paper, 0.46),
      farm: mix("#c3d596", paper, 0.28),
      water,
      waterEdge: mix(s.ink, water, 0.14),
      roadMinor: mix("#ffffff", s.bg, 0.8),
      roadMinorCase: mix(s.ink, paper, 0.12),
      roadMajor: mix("#ffffff", s.bg, 0.95),
      roadMajorCase: mix(s.ink, paper, 0.22),
      roadTrunk: mix("#fff6e0", s.bg, 0.9),
      roadTrunkCase: mix(s.ink, mix(s.accent2, paper, 0.25), 0.3),
      rail: mix(s.ink, paper, 0.28),
      building: mix(s.ink, paper, 0.055),
      label: mix(s.ink, paper, 0.82),
      labelSoft: mix(s.ink, paper, 0.52),
      labelWater: mix("#2f6f90", water, 0.78),
      halo: mix(paper, "#ffffff", 0.8),
      ink: s.ink,
      paper,
      accent: s.accent,
      accent2: s.accent2,
    };
  }
  const land = mix("#06231a", s.bg, 0.55);
  const water = mix("#2c6f86", land, 0.55);
  return {
    dark,
    land,
    landDeep: mix("#000000", land, 0.2),
    residential: mix("#ffffff", land, 0.025),
    built: mix("#ffffff", land, 0.05),
    park: mix("#4e9c72", land, 0.3),
    wood: mix("#3f8a63", land, 0.28),
    farm: mix("#7da15a", land, 0.14),
    water,
    waterEdge: mix("#ffffff", water, 0.1),
    roadMinor: mix("#ffffff", land, 0.12),
    roadMinorCase: mix("#000000", land, 0.25),
    roadMajor: mix("#ffffff", land, 0.26),
    roadMajorCase: mix("#000000", land, 0.3),
    roadTrunk: mix("#ffe9c2", land, 0.34),
    roadTrunkCase: mix("#000000", land, 0.34),
    rail: mix("#ffffff", land, 0.2),
    building: mix("#ffffff", land, 0.06),
    label: mix("#ffffff", land, 0.86),
    labelSoft: mix("#ffffff", land, 0.58),
    labelWater: mix("#bfe5f2", water, 0.8),
    halo: mix("#000000", land, 0.55),
    ink: s.ink,
    paper: land,
    accent: s.accent,
    accent2: s.accent2,
  };
}
