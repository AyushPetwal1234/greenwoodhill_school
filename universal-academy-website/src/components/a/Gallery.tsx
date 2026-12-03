"use client";

import Image from "next/image";
import clsx from "clsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { gallery } from "@/content/school";
import { img } from "@/content/media";
import { gsap, useGSAP } from "@/lib/gsap";
import Icon from "./Icons";
import Modal from "./Modal";
import { Label } from "./ui";

const EASE = [0.16, 1, 0.3, 1] as const;
const COLS = 5;
const ROWS = 3;
const CENTER = Math.floor((COLS * ROWS) / 2); // 7
const FEATURED = "stage-fire";

/** 15 tiles with the featured photo in the middle cell; the 16th item still appears in the rail and lightbox. */
function arrange() {
  const items = [...gallery.items];
  const fi = items.findIndex((g) => g.image === FEATURED);
  const [feat] = items.splice(fi, 1);
  const tiles = items.slice(0, COLS * ROWS - 1);
  tiles.splice(CENTER, 0, feat);
  return tiles;
}
const TILES = arrange();

export default function Gallery() {
  const ref = useRef<HTMLElement>(null);
  const tiles = TILES;
  const all = gallery.items;
  const [cat, setCat] = useState<string>("All");
  const [box, setBox] = useState<number | null>(null);

  useGSAP(
    () => {
      const root = ref.current!;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const grid = root.querySelector<HTMLElement>(".a-mos__grid")!;
        const centre = root.querySelector<HTMLElement>(".a-mos__tile.is-feat")!;
        const others = gsap.utils.toArray<HTMLElement>(".a-mos__tile:not(.is-feat)", root);
        root.classList.add("is-pinned");
        // offsetWidth/Height ignore transforms, so re-measuring on refresh (while the grid is scaled up) stays correct
        const startScale = () => Math.max(window.innerWidth / centre.offsetWidth, window.innerHeight / centre.offsetHeight) * 1.1;
        // scaleX/scaleY explicitly: the `scale` shorthand with a function value only reached scaleY here.
        const s0 = () => startScale();
        gsap.set(grid, { scaleX: s0(), scaleY: s0(), transformOrigin: "50% 50%" });
        gsap.set(others, { autoAlpha: 0, y: (i) => (i % 2 ? 60 : -60), scale: 0.9 });
        gsap.set(".a-mos__bar, .a-mos__foot", { autoAlpha: 0, y: 20 });

        const tl = gsap.timeline({ scrollTrigger: { trigger: root, start: "top top", end: "+=150%", pin: true, scrub: 0.9, invalidateOnRefresh: true } });
        tl.fromTo(grid, { scaleX: s0, scaleY: s0 }, { scaleX: 1, scaleY: 1, ease: "power2.inOut", duration: 1 })
          .to(".a-mos__intro", { autoAlpha: 0, y: -60, ease: "power1.in", duration: 0.35 }, 0)
          .to(".a-mos__feat-shade", { opacity: 0, duration: 0.5 }, 0.2)
          .to(others, { autoAlpha: 1, y: 0, scale: 1, ease: "power2.out", stagger: { each: 0.025, from: "center" }, duration: 0.55 }, 0.3)
          .to(".a-mos__bar, .a-mos__foot", { autoAlpha: 1, y: 0, duration: 0.3 }, 0.8);
        return () => root.classList.remove("is-pinned");
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="gallery" className="a-mos" data-a-theme="dark" aria-labelledby="a-mos-h">
      <div className="a-mos__pin">
        <div className="a-mos__intro">
          <Label n="11" tone="light">
            Glimpse of the gallery
          </Label>
          <h2 id="a-mos-h" className="a-h2 a-mos__h">
            Life on campus, <em>frame by frame.</em>
          </h2>
          <p className="a-mono a-mos__scroll" aria-hidden>
            Scroll to step back
          </p>
        </div>

        <div className="a-mos__bar a-wrap">
          <p className="a-mono a-mos__bar-l">
            <span className="a-mos__bar-n">11</span> Gallery · {all.length} photographs
          </p>
          <div className="a-filter a-filter--dark" role="group" aria-label="Highlight photos by category">
            {["All", ...gallery.categories].map((c) => (
              <button key={c} type="button" className={clsx("a-filter__b", cat === c && "is-on")} aria-pressed={cat === c} onClick={() => setCat(c)}>
                {cat === c && <motion.span layoutId="a-mos-pill" className="a-filter__pill" transition={{ duration: 0.6, ease: EASE }} />}
                <span className="a-filter__l">{c}</span>
              </button>
            ))}
          </div>
        </div>

        <ul className="a-mos__grid">
          {tiles.map((g, i) => {
            const m = img(g.image);
            const feat = i === CENTER;
            const dim = cat !== "All" && g.category !== cat;
            const idx = all.findIndex((x) => x.image === g.image);
            return (
              <li key={g.image} className={clsx("a-mos__tile", feat && "is-feat", dim && "is-dim")}>
                <button type="button" className="a-mos__btn" onClick={() => setBox(idx)} aria-label={`View ${g.caption}`}>
                  <Image src={m.src} alt={m.alt} fill sizes={feat ? "100vw" : "(max-width: 1023px) 50vw, 20vw"} loading="eager" /* tiles live inside a scaled, pinned layer: load up front so none pop in mid-zoom */ />
                  {feat && <span className="a-mos__feat-shade" aria-hidden />}
                  <span className="a-mos__over">
                    <span className="a-mono">{g.category}</span>
                    <b>{g.caption}</b>
                    <span className="a-mos__view">
                      View <span aria-hidden>→</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="a-mos__foot a-wrap">
          <p className="a-mono">Select any photo to open it full screen · arrows, swipe or keys to browse</p>
          <button type="button" className="a-btn a-btn--light" onClick={() => setBox(0)}>
            <span className="a-btn__t">Open the gallery</span>
            <span className="a-btn__i" aria-hidden>
              ↗
            </span>
          </button>
        </div>
      </div>

      <Rail onOpen={setBox} />

      <Lightbox index={box} onClose={() => setBox(null)} onGo={setBox} />
    </section>
  );
}

/** Continuous carousel of every photo; pauses on hover; each opens the lightbox. */
function Rail({ onOpen }: { onOpen: (i: number) => void }) {
  const items = gallery.items;
  return (
    <div className="a-mos__rail" aria-label="All photos">
      <div className="a-mos__railtrack">
        {[0, 1].map((copy) =>
          items.map((g, k) => {
            const t = img(g.image);
            return (
              <button
                key={`${copy}-${g.image}`}
                type="button"
                className="a-mos__thumb"
                onClick={() => onOpen(k)}
                tabIndex={copy ? -1 : 0}
                aria-hidden={copy === 1 || undefined}
                aria-label={copy ? undefined : `Open ${g.caption}`}
              >
                <Image src={t.src} alt="" fill sizes="260px" />
                <span>{g.caption}</span>
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

/** Full-screen carousel: soft cross-fade, ← → arrows, swipe/drag, dot indicators, keyboard. */
function Lightbox({ index, onClose, onGo }: { index: number | null; onClose: () => void; onGo: (i: number) => void }) {
  const items = gallery.items;
  const [dir, setDir] = useState(1);
  const close = useCallback(() => onClose(), [onClose]);
  const go = useCallback(
    (d: number) => {
      if (index === null) return;
      setDir(d);
      onGo((index + d + items.length) % items.length);
    },
    [index, items.length, onGo],
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go]);

  const it = index === null ? null : items[index];
  const m = it ? img(it.image) : null;

  return (
    <Modal open={index !== null} onClose={close} label={it?.caption ?? "Gallery"} className="a-lb2">
      {it && m && (
        <div className="a-lb2__in">
          <motion.div
            className="a-lb2__stage"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.3}
            onDragEnd={(_, info) => {
              if (info.offset.x < -80 || info.velocity.x < -500) go(1);
              else if (info.offset.x > 80 || info.velocity.x > 500) go(-1);
            }}
          >
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.figure
                key={index}
                className="a-lb2__fig"
                initial={{ opacity: 0, x: dir * 60, scale: 1.03 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: dir * -60, scale: 0.98 }}
                transition={{ duration: 0.8, ease: EASE }}
              >
                <Image src={m.src} alt={m.alt} fill sizes="92vw" draggable={false} />
              </motion.figure>
            </AnimatePresence>
          </motion.div>
          <div className="a-lb2__ui">
            <button type="button" className="a-round a-round--glass" onClick={() => go(-1)} aria-label="Previous photo">
              <Icon name="arrowL" size={18} />
            </button>
            <p className="a-lb2__cap">
              <span className="a-mono">
                {String((index ?? 0) + 1).padStart(2, "0")} / {items.length} · {it.category}
              </span>
              <b>{it.caption}</b>
            </p>
            <button type="button" className="a-round a-round--glass" onClick={() => go(1)} aria-label="Next photo">
              <Icon name="arrow" size={18} />
            </button>
          </div>
          <div className="a-lb2__dots" role="tablist" aria-label="Choose a photo">
            {items.map((g, k) => (
              <button
                key={g.image}
                type="button"
                role="tab"
                aria-selected={k === index}
                aria-label={g.caption}
                className={clsx("a-lb2__dot", k === index && "is-on")}
                onClick={() => {
                  setDir(k > (index ?? 0) ? 1 : -1);
                  onGo(k);
                }}
              />
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
