"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { motion } from "motion/react";
import Placeholder from "@/components/shared/Placeholder";
import { rewards } from "@/content/school";
import { img } from "@/content/media";
import { useReveal } from "./Reveal";
import Lightbox, { type LightItem } from "./Lightbox";
import { IStar } from "./icons";

type Reward = (typeof rewards)[number];
const withImg = rewards.filter((r) => r.image);
const ITEMS: LightItem[] = withImg.map((r) => ({ image: r.image!, title: r.title, sub: `${r.by} · ${r.to}` }));
/** The crest and certificate scans: show them whole on paper instead of cropping. */
const CONTAIN = new Set(["cbse-certificate", "crest"]);

function Frame({ r, onOpen }: { r: Reward; onOpen: () => void }) {
  const dragged = useRef(false);
  const m = r.image ? img(r.image) : null;

  return (
    <motion.button
      type="button"
      className="rw-card text-left"
      drag
      dragSnapToOrigin
      dragElastic={0.35}
      dragTransition={{ bounceStiffness: 320, bounceDamping: 22 }}
      whileHover={{ y: -3 }}
      whileDrag={{ scale: 1.03, zIndex: 20 }}
      onDragStart={() => (dragged.current = true)}
      onClick={() => {
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        if (m) onOpen();
      }}
      aria-label={m ? `${r.title}. Open full size` : r.title}
      data-cursor={m ? "View" : "Drag"}
    >
      <span className="rw-pin" aria-hidden />
      {m ? (
        <span className="rw-img block">
          <Image
            src={m.src}
            alt={m.alt}
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw"
            className={CONTAIN.has(r.image!) ? "object-contain p-2" : "object-cover object-[50%_30%]"}
            draggable={false}
          />
        </span>
      ) : (
        <span className="rw-img grid place-items-center bg-[var(--sand)] text-center text-[var(--green-d)]">
          <span>
            <IStar size={28} className="mx-auto text-[var(--sun)]" />
            <span className="b-display mt-2 block text-[26px] leading-[1.05]">{r.title}</span>
          </span>
        </span>
      )}
      <span className="block px-1">
        <span className="b-display block text-[18px] leading-[1.2]">{r.title}</span>
        <span className="mt-1.5 block text-[14px] leading-snug text-[var(--muted)]">{r.by}</span>
        <span className="mt-2 flex flex-wrap items-center gap-2">
          <span className="b-mono text-[11px] uppercase leading-relaxed tracking-[0.1em] text-[var(--green)]">→ {r.to}</span>
          <Placeholder status={r.status} />
        </span>
      </span>
    </motion.button>
  );
}

export default function Rewards() {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  useReveal(root);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: 1 | -1) => setOpen((o) => (o === null ? o : (o + d + ITEMS.length) % ITEMS.length)), []);

  return (
    <section ref={root} id="rewards" className="b-section b-section--panel" aria-labelledby="b-rw-title">
      <div className="b-panel b-grain g-mint py-[clamp(56px,7vw,150px)]">
        <div className="b-mesh" data-drift aria-hidden />
        <div className="b-wrap">
          <div className="grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="b-eyebrow" data-reveal="up">
                Rewards &amp; recognitions
              </p>
              <h2 id="b-rw-title" className="b-h2 mt-4" data-split>
                On the wall of fame.
              </h2>
            </div>
            <p className="b-lead lg:col-span-4" data-reveal="up">
              Institutional and individual honours. Open any frame to see it full size.
            </p>
          </div>
          <div className="rw-wall mt-12">
            {rewards.map((r) => (
              <div key={r.title} data-reveal="drop" className="rw-cell">
                <Frame r={r} onOpen={() => setOpen(withImg.indexOf(r))} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <Lightbox items={ITEMS} index={open} onClose={close} onStep={step} />
    </section>
  );
}
