"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLenis } from "@/components/shared/SmoothScroll";
import { img } from "@/content/media";
import { IArrowL, IArrowR, IClose } from "./icons";

export type LightItem = { image: string; title: string; sub?: string };

/** Full-screen photo viewer with spring zoom, Esc to close, ←/→ to step. */
export default function Lightbox({
  items,
  index,
  onClose,
  onStep,
}: {
  items: LightItem[];
  index: number | null;
  onClose: () => void;
  onStep?: (dir: 1 | -1) => void;
}) {
  const lenis = useLenis();
  const closeBtn = useRef<HTMLButtonElement>(null);
  const open = index !== null;

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onStep?.(1);
      if (e.key === "ArrowLeft") onStep?.(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lenis?.start();
      prev?.focus?.();
    };
  }, [open, lenis, onClose, onStep]);

  const item = open ? items[index] : null;
  const m = item ? img(item.image) : null;

  return (
    <AnimatePresence>
      {item && m && (
        <motion.div
          className="b-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="b-lightbox-bg" onClick={onClose} />
          <motion.figure
            key={item.image}
            className="relative z-[1] flex max-h-full w-full max-w-[1100px] flex-col items-center"
            initial={{ scale: 0.92, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
          >
            <div className="rounded-[20px] bg-white p-2 shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)]">
              <Image
                src={m.src}
                width={m.width}
                height={m.height}
                alt={m.alt}
                sizes="(min-width: 1100px) 1100px, 94vw"
                className="h-auto max-h-[72vh] w-auto rounded-[16px] object-contain"
              />
            </div>
            <figcaption className="mt-5 text-center text-[var(--chalk)]">
              <span className="b-display block text-[clamp(22px,2.4vw,32px)]">{item.title}</span>
              {item.sub && <span className="mt-1 block text-[15px] opacity-80">{item.sub}</span>}
            </figcaption>
          </motion.figure>
          <button ref={closeBtn} type="button" className="b-round absolute right-4 top-4 z-[2] md:right-8 md:top-8" onClick={onClose} aria-label="Close">
            <IClose size={22} />
          </button>
          {onStep && items.length > 1 && (
            <>
              <button type="button" className="b-round absolute left-3 top-1/2 z-[2] -translate-y-1/2 md:left-8" onClick={() => onStep(-1)} aria-label="Previous photo">
                <IArrowL size={20} />
              </button>
              <button type="button" className="b-round absolute right-3 top-1/2 z-[2] -translate-y-1/2 md:right-8" onClick={() => onStep(1)} aria-label="Next photo">
                <IArrowR size={20} />
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
