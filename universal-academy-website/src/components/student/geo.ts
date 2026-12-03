/** SVG geometry helpers. Every coordinate is rounded with toFixed so server and client markup match. */

export const f = (n: number, d = 2) => Number(n.toFixed(d));

export function polar(cx: number, cy: number, r: number, turn: number) {
  const a = turn * Math.PI * 2 - Math.PI / 2;
  return { x: f(cx + r * Math.cos(a)), y: f(cy + r * Math.sin(a)) };
}

/** Arc from 12 o'clock clockwise, `t` in 0–1. */
export function arcPath(cx: number, cy: number, r: number, t: number) {
  const tt = Math.min(Math.max(t, 0), 0.9999);
  const s = polar(cx, cy, r, 0);
  const e = polar(cx, cy, r, tt);
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${tt > 0.5 ? 1 : 0} 1 ${e.x} ${e.y}`;
}

/** A closed, gently wobbling ring: looks like a topographic contour line. */
export function contour(cx: number, cy: number, r: number, amp: number, seed: number, steps = 96) {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * Math.PI * 2;
    const w =
      Math.sin(a * 3 + seed) * amp +
      Math.sin(a * 5 + seed * 1.7) * amp * 0.5 +
      Math.cos(a * 2 + seed * 0.6) * amp * 0.7;
    const x = cx + (r + w) * Math.cos(a - Math.PI / 2);
    const y = cy + (r + w) * Math.sin(a - Math.PI / 2);
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d + "Z";
}
