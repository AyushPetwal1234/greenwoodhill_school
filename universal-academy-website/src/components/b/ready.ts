"use client";

declare global {
  interface Window {
    __bReady?: boolean;
  }
}

/** Run `fn` once the preloader has cleared (or immediately if it was skipped). Returns a cleanup. */
export function onPageReady(fn: () => void): () => void {
  if (window.__bReady) {
    fn();
    return () => {};
  }
  let fired = false;
  const go = () => {
    if (fired) return;
    fired = true;
    fn();
  };
  window.addEventListener("b:ready", go, { once: true });
  const t = window.setTimeout(go, 1500);
  return () => {
    window.removeEventListener("b:ready", go);
    window.clearTimeout(t);
  };
}
