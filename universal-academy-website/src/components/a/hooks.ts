"use client";

import { useSyncExternalStore } from "react";

/** Subscribe to a media query without setState-in-effect. Server snapshot = `fallback`. */
export function useMedia(query: string, fallback = false): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => fallback,
  );
}

let webgl: boolean | null = null;
export function hasWebGL(): boolean {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement("canvas");
    webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webgl = false;
  }
  return webgl;
}

const noop = () => () => {};
export function useWebGL(): boolean {
  return useSyncExternalStore(noop, hasWebGL, () => true);
}

/** Desktop ride query: wide screen and motion allowed. Mirrors the CSS in a.css. */
export const RIDE_QUERY = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";
export const DESKTOP_QUERY = "(min-width: 1024px)";

/** First visit this session shows the stripe preloader. Decided once, shared by preloader and hero. */
const SEEN_KEY = "ua-a-seen";
let firstVisit: boolean | null = null;
export function isFirstVisit(): boolean {
  if (firstVisit !== null) return firstVisit;
  try {
    firstVisit = !sessionStorage.getItem(SEEN_KEY);
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    firstVisit = false;
  }
  return firstVisit;
}
export const PRELOADER_SCRIPT = `try{if(sessionStorage.getItem('${SEEN_KEY}')){var s=document.createElement('style');s.textContent='.a-preloader{display:none!important}';document.head.appendChild(s)}}catch(e){}`;

/** Seeded PRNG so procedural content is stable between renders. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth ridge path through points, for SVG `d`. */
export function ridgePath(pts: [number, number][], close?: { h: number }): string {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  if (close) d += ` L${pts[pts.length - 1][0]},${close.h} L${pts[0][0]},${close.h} Z`;
  return d;
}

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
/** Data saver or ≤2 GB devices: no 3D and no background video, just the poster still. */
export function isLowEnd(): boolean {
  if (typeof navigator === "undefined") return false;
  const n = navigator as Nav;
  return !!n.connection?.saveData || (n.deviceMemory !== undefined && n.deviceMemory <= 2);
}
export function useLowEnd(): boolean {
  return useSyncExternalStore(noop, isLowEnd, () => false);
}
/** 3D quality tier: "low" (DPR 1, no real-time shadows, half the town) on ≤4 GB or ≤4-core machines. */
export function sceneTier(): "high" | "low" {
  const n = navigator as Nav;
  const mem = n.deviceMemory ?? 8;
  const cores = n.hardwareConcurrency ?? 8;
  return mem <= 4 || cores <= 4 ? "low" : "high";
}
/**
 * Run after the window `load` event and the next idle period (poster painted, page settled), but never later
 * than `maxWait` ms: `load` waits for every eager image, and on a cold image cache (Cloudflare resizes each photo
 * on first request) that can take 15 s+, which left the hero on its still poster.
 */
export function afterLoadIdle(cb: () => void, maxWait = 1500): () => void {
  let cancelled = false;
  let started = false;
  let idle = 0;
  const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  const go = () => {
    if (cancelled || started) return;
    started = true;
    window.clearTimeout(cap);
    if (w.requestIdleCallback) idle = w.requestIdleCallback(() => !cancelled && cb(), { timeout: 800 });
    else idle = window.setTimeout(() => !cancelled && cb(), 300);
  };
  const cap = window.setTimeout(go, maxWait);
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
  return () => {
    cancelled = true;
    window.clearTimeout(cap);
    window.removeEventListener("load", go);
    if (w.cancelIdleCallback) w.cancelIdleCallback(idle);
    else window.clearTimeout(idle);
  };
}
