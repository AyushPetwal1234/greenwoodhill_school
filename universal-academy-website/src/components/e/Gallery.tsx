"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { img } from "@/content/media";
import { gallery } from "@/content/school";
import { IChevL, IChevR, IClose } from "./icons";

const items = gallery.items.map((g) => ({ ...g, m: img(g.image) }));

/** Swipeable gallery carousel: scroll-snap with arrows, dots, mouse drag, and a lightbox. School photos only. */
export default function Gallery() {
  const track = useRef<HTMLUListElement>(null);
  const [cur, setCur] = useState(0);
  const [lb, setLb] = useState<number | null>(null);
  const drag = useRef<{ x: number; l: number; moved: boolean } | null>(null);

  const onScroll = useCallback(() => {
    const t = track.current;
    if (!t) return;
    const kids = Array.from(t.children) as HTMLElement[];
    const mid = t.scrollLeft + t.clientWidth / 2;
    let best = 0;
    let bd = Infinity;
    kids.forEach((k, n) => {
      const d = Math.abs(k.offsetLeft + k.offsetWidth / 2 - mid);
      if (d < bd) {
        bd = d;
        best = n;
      }
    });
    setCur(best);
  }, []);

  const to = (n: number) => {
    const t = track.current;
    const k = t?.children[Math.max(0, Math.min(items.length - 1, n))] as HTMLElement | undefined;
    if (t && k) t.scrollTo({ left: k.offsetLeft - (t.clientWidth - k.offsetWidth) / 2, behavior: "smooth" });
  };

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

  return (
    <div className="gal">
      <ul
        ref={track}
        className="gal__track"
        onScroll={onScroll}
        tabIndex={0}
        aria-label="Gallery, scroll sideways"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !track.current) return;
          drag.current = { x: e.clientX, l: track.current.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !track.current) return;
          if (Math.abs(e.clientX - d.x) > 5) {
            d.moved = true;
            track.current.style.scrollSnapType = "none";
          }
          if (d.moved) track.current.scrollLeft = d.l - (e.clientX - d.x);
        }}
        onPointerUp={() => {
          const d = drag.current;
          drag.current = null;
          if (track.current) track.current.style.scrollSnapType = "";
          if (d?.moved) window.setTimeout(() => to(cur), 0);
        }}
        onPointerLeave={() => {
          if (drag.current?.moved && track.current) track.current.style.scrollSnapType = "";
          drag.current = null;
        }}
      >
        {items.map((g, n) => (
          <li key={g.image} className={n === cur ? "is-cur" : ""}>
            <button
              type="button"
              onClick={() => !drag.current?.moved && setLb(n)}
              aria-label={`Open photo: ${g.caption}`}
              draggable={false}
            >
              <Image src={g.m.src} alt={g.m.alt || g.caption} fill sizes="(max-width: 767px) 84vw, (max-width: 1279px) 52vw, 640px" draggable={false} loading={n < 3 ? "eager" : "lazy"} />
              <span className="gal__ov">
                <small>{g.category}</small>
                <b>{g.caption}</b>
                <i>View →</i>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="gal__bar">
        <div className="gal__dots" role="tablist" aria-label="Choose photo">
          {items.map((g, n) => (
            <button key={g.image} type="button" role="tab" aria-selected={n === cur} aria-label={`Photo ${n + 1}: ${g.caption}`} className={n === cur ? "is-on" : ""} onClick={() => to(n)} />
          ))}
        </div>
        <div className="gal__arrows">
          <button type="button" onClick={() => to(cur - 1)} aria-label="Previous photo"><IChevL size={20} /></button>
          <button type="button" onClick={() => to(cur + 1)} aria-label="Next photo"><IChevR size={20} /></button>
        </div>
      </div>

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
