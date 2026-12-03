import type { CSSProperties } from "react";
import { cityById, type Alumnus } from "@/content/alumni";

/** FNV-1a: stable 32-bit hash for seeding avatars and layouts. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Small deterministic PRNG (mulberry32). Same output on server and client. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const r1 = (n: number) => Number(n.toFixed(1));

export function initials(name: string): string {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

export const yy = (batch: number) => `’${String(batch).slice(2)}`;

export function cityName(id: string): string {
  return cityById(id)?.name ?? id;
}

export function place(a: Alumnus): string {
  const c = cityById(a.city);
  return c ? (c.country === "India" ? c.name : `${c.name}, ${c.country}`) : a.city;
}

/* Dates are formatted in IST explicitly so server and client render the same string. */
const TZ = "Asia/Kolkata";
export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, ...opts }).format(new Date(iso));
}
export function fmtTime(iso: string) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)).replace(" ", " ");
}
export function dayMonth(iso: string) {
  return { day: fmtDate(iso, { day: "2-digit" }), month: fmtDate(iso, { month: "short" }), weekday: fmtDate(iso, { weekday: "short" }) };
}

/** Profile fields that count towards completeness, with a human label for the nudge. */
export function completeness(a: Alumnus): { pct: number; missing: string[] } {
  const checks: [boolean, string][] = [
    [!!a.name, "name"],
    [!!a.profession, "profession"],
    [!!a.title, "job title"],
    [!!a.organisation, "organisation"],
    [!!a.city, "city"],
    [!!a.phone, "mobile number"],
    [!!a.linkedin, "LinkedIn"],
    [a.bio.trim().length >= 20, "a short bio"],
    [a.mentor, "mentoring preference"],
  ];
  const done = checks.filter(([ok]) => ok).length;
  return { pct: Math.round((done / checks.length) * 100), missing: checks.filter(([ok]) => !ok).map(([, l]) => l) };
}

/**
 * Balanced rows: no lone card on a row and no empty space at the end of a row.
 * 5 cards at max 3 per row → 3 + 2; 7 at max 4 → 4 + 3. Each item gets the number of items in its row
 * as CSS variables per container width (--k1 phone, --k2 ≥ 560px, --k3 ≥ 880px, --k4 ≥ 1200px),
 * which `.al-grid` (a wrapping flex row) turns into widths.
 */
export function rowSizes(n: number, max: number): number[] {
  if (n <= 0) return [];
  for (let m = Math.max(1, Math.min(max, n)); m >= 1; m--) {
    const rows = Math.ceil(n / m);
    const base = Math.floor(n / rows);
    const extra = n % rows;
    // With 3+ columns a row holding a single card reads as a lone card: try fewer columns instead. In two
    // columns an odd count can't avoid it, so the last card takes the whole row (2+2+1), never one column.
    if (m > 2 && base === 1) continue;
    const out: number[] = [];
    for (let r = 0; r < rows; r++) {
      const inRow = base + (r < extra ? 1 : 0);
      for (let k = 0; k < inRow; k++) out.push(inRow);
    }
    return out;
  }
  return Array(n).fill(1);
}

export function spanStyle(i: number, n: number, cols: [number, number, number, number]): CSSProperties {
  const v: Record<string, number> = {};
  cols.forEach((c, k) => {
    v[`--k${k + 1}`] = rowSizes(n, c)[i] ?? 1;
  });
  return v as CSSProperties;
}
