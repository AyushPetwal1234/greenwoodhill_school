/**
 * The logo's open-book shield, as plain geometry. Coordinates are in the mark's own 161 x 177 viewBox.
 * `SHIELD_PATH` is the outline (green top half, orange bottom half are cut from it below).
 * `shieldPoints()` samples it into a fixed number of points so a CSS polygon() can follow it and GSAP-style
 * code can morph it into a rectangle (same point count, same order, clockwise from the top-left corner).
 */
export const VB = { w: 161, h: 177 } as const;

type P = [number, number];

const START: P = [5, 5];
const SEGS: { n: number; to: P[] }[] = [
  { n: 6, to: [[58, 5]] },
  { n: 14, to: [[68, 5], [75, 11], [80.5, 24]] },
  { n: 14, to: [[86, 11], [93, 5], [103, 5]] },
  { n: 8, to: [[156, 5]] },
  { n: 14, to: [[156, 128]] },
  { n: 16, to: [[156, 148], [128, 161], [80.5, 173]] },
  { n: 16, to: [[33, 161], [5, 148], [5, 128]] },
  { n: 14, to: [[5, 5]] },
];

/** Segment point counts, in order: top-left to top-right (42), right edge (14), bottom (32), left edge (14). */
export const COUNTS = { top: 6 + 14 + 14 + 8, right: 14, bottom: 32, left: 14 } as const;

export function shieldPoints(): P[] {
  const out: P[] = [];
  let cur = START;
  for (const s of SEGS) {
    for (let i = 1; i <= s.n; i++) {
      const t = i / s.n;
      if (s.to.length === 1) {
        out.push([cur[0] + (s.to[0][0] - cur[0]) * t, cur[1] + (s.to[0][1] - cur[1]) * t]);
      } else {
        const [c1, c2, e] = s.to;
        const u = 1 - t;
        out.push([
          u * u * u * cur[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * e[0],
          u * u * u * cur[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * e[1],
        ]);
      }
    }
    cur = s.to[s.to.length - 1];
  }
  return out;
}

/** The same number of points laid on a rectangle (x0,y0,x1,y1), clockwise from the top-left. Corners stay corners. */
export function rectPoints(x0: number, y0: number, x1: number, y1: number): P[] {
  const out: P[] = [];
  const { top, right, bottom, left } = COUNTS;
  for (let i = 1; i <= top; i++) out.push([x0 + ((x1 - x0) * i) / top, y0]);
  for (let i = 1; i <= right; i++) out.push([x1, y0 + ((y1 - y0) * i) / right]);
  for (let i = 1; i <= bottom; i++) out.push([x1 - ((x1 - x0) * i) / bottom, y1]);
  for (let i = 1; i <= left; i++) out.push([x0, y1 - ((y1 - y0) * i) / left]);
  return out;
}

/** CSS polygon() with percentages, for the static (no-JS, phone) version. */
export function shieldPolygonPercent(): string {
  return `polygon(${shieldPoints()
    .map(([x, y]) => `${((x / VB.w) * 100).toFixed(2)}% ${((y / VB.h) * 100).toFixed(2)}%`)
    .join(",")})`;
}

/* Outline strokes drawn on at load: green top half, orange bottom half (with the book's page curves). */
export const GREEN_PATH = "M5 92 V5 H58 C68 5 75 11 80.5 24 C86 11 93 5 103 5 H156 V92";
export const ORANGE_PATH = "M5 104 V128 C5 148 33 161 80.5 173 C128 161 156 148 156 128 V104";
/** Inner page curves of the orange half (the open book). */
export const PAGES_PATH = "M24 108 C52 106 72 112 80.5 138 C89 112 109 106 137 108 M80.5 138 V170";
