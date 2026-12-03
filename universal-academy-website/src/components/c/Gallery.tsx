"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { gallery } from "@/content/school";
import { Icon, Label, Photo } from "./ui";
import Lightbox, { type LightboxItem } from "./Lightbox";

const AUTO_MS = 5500;

/**
 * Glimpse of Gallery: a large featured photo with a slow soft crossfade, hover overlay with caption
 * and "View →", arrows, drag/swipe, dot indicators and a continuous filmstrip underneath.
 */
export default function Gallery() {
  const root = useRef<HTMLElement>(null);
  const items = gallery.items;
  const [idx, setIdx] = useState(0);
  const [hover, setHover] = useState(false);
  const [open, setOpen] = useState<LightboxItem | null>(null);
  const drag = useRef<{ x: number; id: number } | null>(null);
  const moved = useRef(false);

  const go = useCallback((i: number) => setIdx((i + items.length) % items.length), [items.length]);

  useEffect(() => {
    if (hover || open || prefersReducedMotion()) return;
    const t = window.setTimeout(() => go(idx + 1), AUTO_MS);
    return () => clearTimeout(t);
  }, [idx, hover, open, go]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(gsap.utils.toArray(".c-gal__head > *", root.current), {
        y: 30,
        autoAlpha: 0,
        stagger: 0.08,
        duration: 1.2,
        ease: "expo.out",
        scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
      });
      gsap.from(".c-gal__stage", { clipPath: "inset(10% 10% 10% 10%)", duration: 1.8, ease: "expo.inOut", scrollTrigger: { trigger: root.current, start: "top 60%", once: true } });
      // continuous filmstrip
      const strip = root.current!.querySelector<HTMLElement>(".c-gal__strip-track")!;
      const tween = gsap.to(strip, { xPercent: -50, duration: 70, ease: "none", repeat: -1 });
      const vp = root.current!.querySelector<HTMLElement>(".c-gal__strip")!;
      const slow = () => gsap.to(tween, { timeScale: 0, duration: 0.8 });
      const fast = () => gsap.to(tween, { timeScale: 1, duration: 0.8 });
      vp.addEventListener("pointerenter", slow);
      vp.addEventListener("pointerleave", fast);
      vp.addEventListener("focusin", slow);
      vp.addEventListener("focusout", fast);
      return () => {
        vp.removeEventListener("pointerenter", slow);
        vp.removeEventListener("pointerleave", fast);
        vp.removeEventListener("focusin", slow);
        vp.removeEventListener("focusout", fast);
      };
    },
    { scope: root },
  );

  const it = items[idx];
  const view = () => {
    if (moved.current) {
      moved.current = false;
      return;
    }
    openItem();
  };
  const openItem = () => setOpen({ image: it.image, title: it.caption, lines: [it.category], label: "Gallery" });

  return (
    <section ref={root} id="campus" className="c-gal c-tone--graphite" aria-label="Glimpse of gallery">
      <div className="c-gal__head">
        <Label hi="दीर्घा" en="Glimpse of Gallery" />
        <h2 className="c-h2">
          A glimpse of <em>school life</em>
        </h2>
        <p className="c-gal__cats">{gallery.categories.join(" · ")}</p>
      </div>

      <div
        className="c-gal__stage"
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, id: e.pointerId };
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d) return;
          const dx = e.clientX - d.x;
          moved.current = Math.abs(dx) > 50;
          if (moved.current) go(idx + (dx < 0 ? 1 : -1));
        }}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured photographs"
      >
        {items.map((g, i) => (
          <div key={g.image} className={clsx("c-gal__slide", i === idx && "is-on")} aria-hidden={i !== idx}>
            <Photo k={g.image} sizes="(min-width:1024px) 84vw, 100vw" />
          </div>
        ))}
        <div className="c-grid-lines c-grid-lines--soft" aria-hidden />
        <button type="button" className="c-gal__overlay" data-cursor="Open" onClick={view} aria-label={`View photo: ${it.caption}`}>
          <span className="c-gal__cap">
            <span className="c-gal__cat">{it.category}</span>
            <span className="c-gal__title">{it.caption}</span>
          </span>
          <span className="c-gal__view">
            View <Icon name="arrow" size={18} />
          </span>
        </button>
        <span className="c-gal__count" aria-hidden>
          {String(idx + 1).padStart(2, "0")} <i /> {String(items.length).padStart(2, "0")}
        </span>
      </div>

      <div className="c-gal__nav">
        <button type="button" className="c-round" onClick={() => go(idx - 1)} aria-label="Previous photo">
          <Icon name="arrowL" />
        </button>
        <div className="c-gal__dots" role="tablist" aria-label="Choose photo">
          {items.map((g, i) => (
            <button key={g.image} type="button" role="tab" aria-selected={i === idx} aria-label={g.caption} className={clsx("c-gal__dot", i === idx && "is-on")} onClick={() => go(i)}>
              <i />
            </button>
          ))}
        </div>
        <button type="button" className="c-round" onClick={() => go(idx + 1)} aria-label="Next photo">
          <Icon name="arrow" />
        </button>
      </div>

      <div className="c-gal__strip">
        <ul className="c-gal__strip-track">
          {[...items, ...items].map((g, i) => (
            <li key={`${g.image}-${i}`} aria-hidden={i >= items.length || undefined}>
              <button type="button" className={clsx("c-gal__thumb", i % items.length === idx && "is-on")} onClick={() => go(i % items.length)} tabIndex={i >= items.length ? -1 : 0} aria-label={`Show ${g.caption}`}>
                <Photo k={g.image} sizes="180px" />
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open && <Lightbox item={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
