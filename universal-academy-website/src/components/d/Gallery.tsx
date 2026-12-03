"use client";

import Image from "next/image";
import clsx from "clsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { gallery } from "@/content/school";
import { img } from "@/content/media";
import { Head, Section } from "./Bits";
import Icon from "./icons";

type Item = { image: string; category: string; caption: string };

/** More real school photos, so every row is longer than the screen and nothing repeats in view. */
const EXTRA: Item[] = [
  { image: "event-models", category: "Campus Life", caption: "Maths models at Experience Day" },
  { image: "sport-chess", category: "Sports", caption: "The school chess competition" },
  { image: "kg-hands-2", category: "Cultural Events", caption: "The Early Years on stage" },
  { image: "event-science", category: "Outdoor Education", caption: "The biology science exhibition" },
  { image: "sport-fencing", category: "Sports", caption: "Fencing" },
  { image: "computer-lab", category: "Campus Life", caption: "The computer lab" },
  { image: "event-talk", category: "Outdoor Education", caption: "A talk by Major Abhimanyu" },
  { image: "class-seniors", category: "Campus Life", caption: "Reading in the library" },
  { image: "sport-football-ground", category: "Sports", caption: "Girls' football" },
  { image: "lab-physics", category: "Campus Life", caption: "The physics lab" },
  { image: "event-ptm", category: "Campus Life", caption: "A parent–teacher meeting" },
];
/** Photos already shown in the sports band, the hub and elsewhere on the page are not repeated here. */
const HIDE = new Set(["sport-hurdles", "sport-basketball", "sport-yoga", "sport-pyramid", "sport-flag", "campus-sportsday", "sportsday-tent", "sport-cricket", "sport-torchrun", "kg-hands", "lab-chemistry", "library", "campus-main"]);

const ROW_H = { 0: 230, 1: 290, 2: 230 } as const;

function Row({ items, speed, height, onOpen, reduced }: { items: Item[]; speed: number; height: number; onOpen: (i: Item) => void; reduced: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const st = useRef({ x: 0, w: 0, paused: false, vis: true, drag: false, moved: 0, last: 0 });
  // two copies so the loop is seamless; widths come from each photo's own proportions
  const cards = useMemo(() => items.map((g) => { const m = img(g.image); return { ...g, w: Math.round(height * Math.min(1.5, Math.max(0.72, m.width / m.height))) }; }), [items, height]);
  const total = cards.reduce((a, c) => a + c.w + 14, 0);

  useEffect(() => {
    if (reduced) return;
    const s = st.current;
    s.w = total;
    let raf = 0;
    let t0 = performance.now();
    const io = new IntersectionObserver(([e]) => (s.vis = e.isIntersecting), { rootMargin: "100px" });
    if (wrap.current) io.observe(wrap.current);
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - t0) / 1000);
      t0 = t;
      if (s.vis && !s.paused && !s.drag) s.x += speed * dt;
      if (s.w) s.x = ((s.x % s.w) + s.w) % s.w;
      if (track.current) track.current.style.transform = `translate3d(${-s.x}px,0,0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [speed, total, reduced]);

  const s = st.current;
  return (
    <div
      ref={wrap}
      className="d-gal__row"
      style={{ ["--h" as string]: `${height}px` }}
      onMouseEnter={() => (s.paused = true)}
      onMouseLeave={() => (s.paused = false)}
      onFocus={() => (s.paused = true)}
      onBlur={() => (s.paused = false)}
      onPointerDown={(e) => { s.drag = true; s.moved = 0; s.last = e.clientX; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (!s.drag) return; const dx = e.clientX - s.last; s.last = e.clientX; s.moved += Math.abs(dx); s.x -= dx; }}
      onPointerUp={() => { s.drag = false; }}
      onPointerCancel={() => { s.drag = false; }}
      onClickCapture={(e) => { if (s.moved > 8) { e.stopPropagation(); e.preventDefault(); s.moved = 0; } }}
    >
      <ul ref={track} className="d-gal__track">
        {[...cards, ...(reduced ? [] : cards)].map((g, n) => (
          <li key={`${g.image}-${n}`} className="d-gal__item" style={{ width: g.w }} aria-hidden={n >= cards.length || undefined}>
            <button type="button" tabIndex={n >= cards.length ? -1 : 0} onClick={() => onOpen(g)} aria-label={`View larger: ${g.caption}`}>
              <Image src={img(g.image).src} alt={n >= cards.length ? "" : img(g.image).alt} fill sizes={`${g.w}px`} draggable={false} />
              <span className="d-gal__cap"><small>{g.category}</small>{g.caption}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Gallery: rows of photos gliding in opposite directions. Hover or focus pauses, drag scrubs, click opens the large view. */
export default function Gallery() {
  const [cat, setCat] = useState("All");
  const [big, setBig] = useState<Item | null>(null);
  const [reduced, setReduced] = useState(false);
  const [phone, setPhone] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const r = window.matchMedia("(prefers-reduced-motion: reduce)");
    const p = window.matchMedia("(max-width: 767px)");
    const sync = () => { setReduced(r.matches); setPhone(p.matches); };
    sync();
    r.addEventListener("change", sync);
    p.addEventListener("change", sync);
    return () => { r.removeEventListener("change", sync); p.removeEventListener("change", sync); };
  }, []);

  const all: Item[] = useMemo(() => {
    const seen = new Set<string>();
    return [...gallery.items, ...EXTRA].filter((g) => !HIDE.has(g.image) && !seen.has(g.image) && seen.add(g.image));
  }, []);
  const items = all.filter((g) => cat === "All" || g.category === cat);
  const rowsN = phone ? (items.length >= 12 ? 2 : 1) : items.length >= 15 ? 3 : items.length >= 8 ? 2 : 1;
  const rows = Array.from({ length: rowsN }, (_, r) => items.filter((_, i) => i % rowsN === r));
  const loops = !reduced && items.length >= 6;

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (big && !d.open) d.showModal();
    if (!big && d.open) d.close();
  }, [big]);
  const bm = big ? img(big.image) : null;

  return (
    <Section id="gallery" className="d-gal">
      <Head kicker="School life" title={<>A glimpse of the <em>gallery</em></>} sub="Real photos from classrooms, the field and the stage." />
      <div className="d-gal__filters" role="group" aria-label="Filter photos">
        {["All", ...gallery.categories].map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} className={clsx("d-pill", cat === c && "is-on")} onClick={() => setCat(c)}>
            {c}
          </button>
        ))}
      </div>
      {loops ? (
        <div className="d-gal__rows" key={`${cat}-${rowsN}`}>
          {rows.map((r, i) => (
            <Row key={i} items={r.length >= 4 ? r : items} speed={(i % 2 ? -1 : 1) * (28 + i * 10)} height={Math.round((ROW_H[i as 0 | 1 | 2] ?? 230) * (phone ? 0.62 : 1))} onOpen={setBig} reduced={false} />
          ))}
        </div>
      ) : (
        <ul className="d-gal__grid">
          {items.map((g) => (
            <li key={g.image}>
              <button type="button" onClick={() => setBig(g)} aria-label={`View larger: ${g.caption}`}>
                <Image src={img(g.image).src} alt={img(g.image).alt} fill sizes="(max-width: 767px) 46vw, 22vw" />
                <span className="d-gal__cap"><small>{g.category}</small>{g.caption}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog ref={dlg} className="d-lightbox" aria-label="Photo" onClose={() => setBig(null)} onClick={(e) => e.target === dlg.current && setBig(null)}>
        {bm && big && (
          <figure>
            <div className="d-lightbox__img">
              <Image src={bm.src} alt={bm.alt} fill sizes="92vw" />
            </div>
            <figcaption>{big.caption} <small>{big.category}</small></figcaption>
          </figure>
        )}
        <button type="button" className="d-film__x" onClick={() => setBig(null)} aria-label="Close photo"><Icon name="close" size={20} /></button>
      </dialog>
    </Section>
  );
}
