"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { img } from "@/content/media";
import { gallery } from "@/content/school";
import { IChevL, IChevR, IClose } from "./icons";

const items = gallery.items.map((g) => ({ ...g, m: img(g.image) }));
const CATS = ["All", ...gallery.categories];
/** Varied page sizes: width in px and the picture's aspect, repeated down each row. */
const SIZES: [number, string][] = [
  [300, "4 / 5"],
  [236, "1 / 1"],
  [348, "5 / 4"],
  [268, "4 / 5"],
  [320, "1 / 1"],
  [250, "4 / 5"],
  [336, "5 / 4"],
  [284, "1 / 1"],
];
const ROWS = [
  { list: items.slice(0, 8), offset: 0, speed: 34, dir: 1 },
  { list: items.slice(8, 16), offset: 8, speed: 22, dir: -1 },
];

const reducedQ = "(prefers-reduced-motion: reduce)";
const useReduced = () =>
  useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(reducedQ);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(reducedQ).matches,
    () => false,
  );

type Item = (typeof items)[number];
const holdFor = (s: { hold: number }, ms: number) => void (s.hold = performance.now() + ms);

function Page({ g, n, size, dim, hidden, onOpen }: { g: Item; n: number; size: [number, string]; dim: boolean; hidden?: boolean; onOpen: (n: number) => void }) {
  return (
    <li className="gp" data-dim={dim ? "" : undefined} style={{ ["--w" as string]: `${size[0]}px`, ["--rot" as string]: `${n % 2 ? 1.4 : -1.4}deg`, ["--ar" as string]: size[1] }} aria-hidden={hidden || undefined}>
      <button type="button" tabIndex={hidden ? -1 : 0} onClick={() => onOpen(n)} aria-label={`Open photo: ${g.caption}`} draggable={false}>
        <span className="gp__img">
          <Image src={g.m.src} alt={hidden ? "" : g.m.alt || g.caption} fill sizes="340px" draggable={false} loading={n < 4 ? "eager" : "lazy"} />
        </span>
        <span className="gp__cap">
          <b>{g.caption}</b>
          <small>{g.category}</small>
        </span>
      </button>
    </li>
  );
}

/**
 * Photos as polaroid pages gliding in two rows, in opposite directions at different speeds. Seamless (each row is
 * its own photos, doubled), pauses on hover, focus and touch, drag to scrub, click opens the lightbox.
 * Chips spotlight a category without removing photos, so nothing repeats in view. Reduced motion: a still grid.
 */
export default function GalleryRows() {
  const reduced = useReduced();
  const [cat, setCat] = useState("All");
  const [lb, setLb] = useState<number | null>(null);
  const tracks = useRef<(HTMLUListElement | null)[]>([]);
  const state = useRef(ROWS.map((r) => ({ x: r.dir > 0 ? 0 : 400, hover: false, drag: false, moved: 0, last: 0, vis: true, hold: 0 })));
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let t0 = performance.now();
    const io = new IntersectionObserver(([e]) => state.current.forEach((s) => (s.vis = e.isIntersecting)), { rootMargin: "100px" });
    if (wrap.current) io.observe(wrap.current);
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - t0) / 1000);
      t0 = t;
      ROWS.forEach((r, i) => {
        const el = tracks.current[i];
        const s = state.current[i];
        if (!el) return;
        const half = el.scrollWidth / 2;
        if (!half) return;
        if (s.vis && !s.hover && !s.drag && t > s.hold) s.x += r.dir * r.speed * dt;
        s.x = ((s.x % half) + half) % half;
        el.style.transform = `translate3d(${-s.x}px,0,0)`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [reduced]);

  useEffect(() => {
    if (lb === null) return;
    document.documentElement.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLb(null);
      if (e.key === "ArrowRight") setLb((n) => (n === null ? n : (n + 1) % items.length));
      if (e.key === "ArrowLeft") setLb((n) => (n === null ? n : (n - 1 + items.length) % items.length));
    };
    window.addEventListener("keydown", k);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", k);
    };
  }, [lb]);

  const open = useCallback((n: number) => setLb(n), []);
  const dimmed = (g: Item) => cat !== "All" && g.category !== cat;

  const chips = (
    <div className="gal2__chips" role="group" aria-label="Spotlight a category">
      {CATS.map((c) => (
        <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>
          {c}
        </button>
      ))}
    </div>
  );

  return (
    <div className="gal2" ref={wrap}>
      <div className="e-wrap">{chips}</div>
      {reduced ? (
        <ul className="gal2__still e-wrap">
          {items.map((g, n) => (
            <Page key={g.image} g={g} n={n} size={SIZES[n % 8]} dim={dimmed(g)} onOpen={open} />
          ))}
        </ul>
      ) : (
        ROWS.map((r, i) => (
          <div
            key={i}
            className="gal2__row"
            data-cursor-row
            onPointerEnter={(e) => e.pointerType === "mouse" && void (state.current[i].hover = true)}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") state.current[i].hover = false;
            }}
            onFocus={() => void (state.current[i].hover = true)}
            onBlur={() => void (state.current[i].hover = false)}
            onPointerDown={(e) => {
              const s = state.current[i];
              s.drag = true;
              s.moved = 0;
              s.last = e.clientX;
            }}
            onPointerMove={(e) => {
              const s = state.current[i];
              if (!s.drag) return;
              const dx = e.clientX - s.last;
              s.last = e.clientX;
              s.moved += Math.abs(dx);
              // only a real drag captures the pointer, so a plain click still reaches the photo button
              if (s.moved > 6 && !(e.currentTarget as HTMLElement).hasPointerCapture?.(e.pointerId)) (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
              s.x -= dx;
            }}
            onPointerUp={(e) => {
              const s = state.current[i];
              s.drag = false;
              holdFor(s, e.pointerType === "mouse" ? 0 : 1500);
            }}
            onPointerCancel={() => void (state.current[i].drag = false)}
            onClickCapture={(e) => {
              if (state.current[i].moved > 6) {
                e.stopPropagation();
                e.preventDefault();
              }
            }}
          >
            <ul ref={(el) => void (tracks.current[i] = el)} className="gal2__track">
              {[0, 1].map((copy) =>
                r.list.map((g, k) => <Page key={`${copy}-${g.image}`} g={g} n={r.offset + k} size={SIZES[(k + i * 3) % 8]} dim={dimmed(g)} hidden={copy === 1} onOpen={open} />),
              )}
            </ul>
          </div>
        ))
      )}

      {lb !== null && (
        <div className="e-film gal__lb" data-lenis-prevent role="dialog" aria-modal="true" aria-label="Photo" onClick={(e) => e.target === e.currentTarget && setLb(null)}>
          <button type="button" className="e-film__x" onClick={() => setLb(null)} aria-label="Close photo"><IClose size={22} /></button>
          <figure>
            <Image src={items[lb].m.src} alt={items[lb].m.alt || items[lb].caption} width={items[lb].m.width} height={items[lb].m.height} sizes="92vw" />
            <figcaption>{items[lb].caption} · {items[lb].category}</figcaption>
          </figure>
          <button type="button" className="gal__lbn gal__lbn--l" onClick={() => setLb((lb - 1 + items.length) % items.length)} aria-label="Previous photo"><IChevL size={24} /></button>
          <button type="button" className="gal__lbn gal__lbn--r" onClick={() => setLb((lb + 1) % items.length)} aria-label="Next photo"><IChevR size={24} /></button>
        </div>
      )}
    </div>
  );
}
