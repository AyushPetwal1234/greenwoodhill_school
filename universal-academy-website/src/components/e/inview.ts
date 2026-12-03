"use client";

/**
 * Bulletproof "play once when it scrolls in".
 * Content is visible by default. An element only gets its hidden "from" state (prepare) if it is below the fold at
 * registration. It plays when ANY part of it comes within the viewport, and it is simply finished (natural state)
 * if it was scrolled past, if a safety timer runs out, or if anything is cleaned up. Driven by scroll, resize, hash
 * changes and a slow interval, so fast scrolls, Lenis, jumps to anchors and resizes can never leave it half done.
 */
type Hooks = { prepare: () => void; play: (index: number) => void; finish: () => void };
type W = Hooks & { el: Element };

const list = new Set<W>();
let raf = 0;
let bound = false;
let timer = 0;
const SAFETY_MS = 1500;

function run(w: W, instant: boolean, index: number) {
  list.delete(w);
  if (instant) return w.finish();
  w.play(index);
  window.setTimeout(w.finish, SAFETY_MS);
}

function check() {
  raf = 0;
  const vh = window.innerHeight;
  let i = 0;
  // in document order, so a batch staggers top to bottom
  const due: { w: W; top: number; above: boolean }[] = [];
  for (const w of list) {
    const r = w.el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.bottom < 0) due.push({ w, top: r.top, above: true });
    else if (r.top < vh * 0.95) due.push({ w, top: r.top, above: false });
  }
  due.sort((a, b) => a.top - b.top).forEach(({ w, above }) => run(w, above, above ? 0 : i++));
  if (!list.size && bound) unbind();
}

const kick = () => {
  if (!raf) raf = requestAnimationFrame(check);
};
function bind() {
  if (bound) return;
  bound = true;
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", kick);
  window.addEventListener("hashchange", kick);
  window.addEventListener("load", kick);
  timer = window.setInterval(kick, 350);
}
function unbind() {
  bound = false;
  window.removeEventListener("scroll", kick);
  window.removeEventListener("resize", kick);
  window.removeEventListener("hashchange", kick);
  window.removeEventListener("load", kick);
  window.clearInterval(timer);
}

/** Returns a cleanup that finishes (natural state) and unregisters. */
export function watch(el: Element | null, hooks: Hooks): () => void {
  if (!el) return () => {};
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  // hidden, already in view, or already behind us: leave it natural
  if ((r.width === 0 && r.height === 0) || r.bottom < 0 || r.top < vh * 0.95) return () => {};
  const w: W = { el, ...hooks };
  hooks.prepare();
  list.add(w);
  bind();
  kick();
  return () => {
    list.delete(w);
    hooks.finish();
  };
}
