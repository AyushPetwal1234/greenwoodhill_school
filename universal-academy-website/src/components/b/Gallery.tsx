"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { gallery } from "@/content/school";
import { img } from "@/content/media";
import { prefersReducedMotion } from "@/lib/gsap";
import { useReveal } from "./Reveal";
import Lightbox from "./Lightbox";
import { IArrowL, IArrowR } from "./icons";

const CATS = ["All", ...gallery.categories] as const;

export default function Gallery() {
  const root = useRef<HTMLElement>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const [cat, setCat] = useState<string>("All");
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  const [hover, setHover] = useState(false);
  const [inView, setInView] = useState(false);
  const [box, setBox] = useState<number | null>(null);
  useReveal(root);

  const list = gallery.items.filter((g) => cat === "All" || g.category === cat);
  const len = list.length;
  const cur = list[Math.min(idx, len - 1)];
  const m = img(cur.image);

  const go = useCallback(
    (d: 1 | -1) => {
      setDir(d);
      setIdx((i) => (i + d + len) % len);
    },
    [len],
  );

  // Continuous carousel: advances on its own while visible, pauses on hover / lightbox.
  useEffect(() => {
    if (!inView || hover || box !== null || prefersReducedMotion()) return;
    const t = window.setInterval(() => go(1), 4200);
    return () => window.clearInterval(t);
  }, [inView, hover, box, go]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Keep the active thumbnail in view inside the rail (without moving the page).
  useEffect(() => {
    const rail = thumbs.current;
    const t = rail?.querySelector<HTMLElement>(`[data-i="${idx}"]`);
    if (!rail || !t) return;
    rail.scrollTo({ left: t.offsetLeft - (rail.clientWidth - t.clientWidth) / 2, behavior: "smooth" });
  }, [idx, cat]);

  const select = (i: number) => {
    setDir(i >= idx ? 1 : -1);
    setIdx(i);
  };
  const pick = (c: string) => {
    setCat(c);
    setIdx(0);
    setDir(1);
  };
  const lightItems = list.map((g) => ({ image: g.image, title: g.caption, sub: g.category }));
  const closeBox = useCallback(() => setBox(null), []);
  const stepBox = useCallback(
    (d: 1 | -1) => {
      setBox((b) => (b === null ? b : (b + d + len) % len));
      go(d);
    },
    [len, go],
  );

  return (
    <section ref={root} id="gallery" className="b-section" aria-labelledby="b-gal-title">
      <span id="campus" className="absolute -top-24" aria-hidden />
      <div className="b-wrap">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="b-eyebrow" data-reveal="up">
              Glimpse of gallery
            </p>
            <h2 id="b-gal-title" className="b-h2 mt-5" data-split>
              Caught on camera.
            </h2>
          </div>
          <LayoutGroup id="b-gal">
            <div className="flex flex-wrap gap-2 lg:col-span-6 lg:justify-end" role="group" aria-label="Gallery categories" data-reveal="up">
              {CATS.map((c) => (
                <button key={c} type="button" className="b-filter" aria-pressed={cat === c} onClick={() => pick(c)}>
                  {cat === c && <motion.span layoutId="b-gal-pill" className="b-filter-pill" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                  <span className="relative z-[1]">{c}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
        </div>

        <div className="mt-10" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
          <motion.div
            className="gal-feature"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.4}
            onDragStart={() => (dragged.current = true)}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60 || info.velocity.x < -500) go(1);
              else if (info.offset.x > 60 || info.velocity.x > 500) go(-1);
            }}
            onClick={(e) => {
              // A click (not a swipe) on the photo opens it; the View button stays the keyboard route.
              if ((e.target as HTMLElement).closest("button")) return;
              if (dragged.current) {
                dragged.current = false;
                return;
              }
              setBox(Math.min(idx, len - 1));
            }}
            data-cursor="Open"
            aria-roledescription="carousel"
            aria-label={`Gallery: ${cur.caption}, ${Math.min(idx, len - 1) + 1} of ${len}`}
          >
            <AnimatePresence initial={false} custom={dir}>
              <motion.div
                key={cur.image}
                className="gal-slide"
                custom={dir}
                style={{ zIndex: 1 }}
                initial={{ clipPath: dir > 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)", scale: 1.12 }}
                animate={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1, zIndex: 1 }}
                exit={{ scale: 1.04, x: `${dir * -5}%`, zIndex: 0, transition: { duration: 1.1, ease: [0.16, 1, 0.3, 1] } }}
                transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
              >
                <Image src={m.src} alt={m.alt} fill sizes="(min-width: 1440px) 1312px, 100vw" draggable={false} />
              </motion.div>
            </AnimatePresence>
            <div className="gal-over">
              <div>
                <p className="b-mono text-[12px] uppercase tracking-[0.14em] opacity-80">{cur.category}</p>
                <p className="b-display mt-2 text-[clamp(30px,4vw,60px)]">{cur.caption}</p>
              </div>
              <button
                type="button"
                className="b-btn b-btn--sun"
                onClick={() => {
                  if (dragged.current) {
                    dragged.current = false;
                    return;
                  }
                  setBox(Math.min(idx, len - 1));
                }}
                data-cursor="Open"
              >
                <span className="b-btn-in">
                  View <IArrowR size={18} />
                </span>
              </button>
            </div>
            <span className="b-chip absolute left-4 top-4 z-[4] md:left-6 md:top-6">
              {String(Math.min(idx, len - 1) + 1).padStart(2, "0")} / {String(len).padStart(2, "0")}
            </span>
          </motion.div>

          <div className="mt-6 flex items-center gap-4">
            <button type="button" className="b-round" onClick={() => go(-1)} aria-label="Previous photo">
              <IArrowL size={20} />
            </button>
            <div className="flex min-w-0 flex-1 justify-center">
              <div className="hidden flex-wrap justify-center md:flex" role="group" aria-label="Choose photo">
                {list.map((g, i) => (
                  <button key={g.image} type="button" className="gal-dot" aria-current={i === idx} aria-label={`Photo ${i + 1}: ${g.caption}`} onClick={() => select(i)}>
                    <i />
                  </button>
                ))}
              </div>
              <div className="flex w-full gap-1 md:hidden" aria-hidden>
                {list.map((g, i) => (
                  <span key={g.image} className={`h-[5px] flex-1 rounded-full ${i === idx ? "bg-[var(--green-d)]" : "bg-[var(--ink)]/15"}`} />
                ))}
              </div>
            </div>
            <button type="button" className="b-round" onClick={() => go(1)} aria-label="Next photo">
              <IArrowR size={20} />
            </button>
          </div>

          <div ref={thumbs} className="gal-thumbs mt-5" aria-label="Thumbnails">
            {list.map((g, i) => {
              const t = img(g.image);
              return (
                <button key={g.image} type="button" data-i={i} className="gal-thumb" aria-current={i === idx} aria-label={g.caption} onClick={() => select(i)}>
                  <Image src={t.src} alt="" fill sizes="132px" className="object-cover" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <Lightbox items={lightItems} index={box} onClose={closeBox} onStep={stepBox} />
    </section>
  );
}
