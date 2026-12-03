"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { watch } from "./inview";

const IMG_CARDS = ".stage, .ach__c, .feat__c";
const CLEAR = "opacity,visibility,transform,scale,x,y";

/**
 * Scroll entrances for everything inside, built to always end in the natural state (see inview.ts).
 *  - [data-r]   rises and fades (tiles settle from a slight scale); inline styles are cleared when done
 *  - .e-h2      lines rise out of a mask, then the split is reverted so the heading is plain text again
 *  - photo cards: the PICTURE settles from 1.12 to 1 (the card and its caption are never clipped or moved)
 * While an element is mid-reveal it carries data-rp so its CSS transitions cannot fight the tween.
 */
export default function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const phone = window.matchMedia("(max-width: 767px)").matches;
      const stops: (() => void)[] = [];

      gsap.utils.toArray<HTMLElement>("[data-r]", root.current).forEach((el) => {
        const tile = el.classList.contains("tile");
        const done = () => {
          gsap.killTweensOf(el);
          gsap.set(el, { clearProps: CLEAR });
          el.removeAttribute("data-rp");
        };
        stops.push(
          watch(el, {
            prepare: () => {
              el.setAttribute("data-rp", "");
              gsap.set(el, { opacity: 0, y: phone ? 16 : 26, scale: tile ? 0.97 : 1 });
            },
            play: (i) => void gsap.to(el, { opacity: 1, y: 0, scale: 1, duration: 1, delay: Math.min(i, 6) * 0.08, ease: "power3.out", overwrite: true, onComplete: done }),
            finish: done,
          }),
        );
      });

      gsap.utils.toArray<HTMLElement>(IMG_CARDS, root.current).forEach((card) => {
        const pic = card.querySelector<HTMLElement>("img");
        if (!pic) return;
        const done = () => {
          gsap.killTweensOf(pic);
          gsap.set(pic, { clearProps: "transform,scale" });
        };
        stops.push(watch(card, { prepare: () => void gsap.set(pic, { scale: 1.12 }), play: () => void gsap.to(pic, { scale: 1, duration: 1.3, ease: "power3.out", overwrite: true, onComplete: done }), finish: done }));
      });

      gsap.utils.toArray<HTMLElement>(".e-h2", root.current).forEach((h) => {
        let split: SplitText | null = null;
        const done = () => {
          if (split) {
            gsap.killTweensOf(split.lines);
            split.revert();
            split = null;
          }
        };
        stops.push(
          watch(h, {
            prepare: () => {
              split = SplitText.create(h, { type: "lines", mask: "lines" });
              gsap.set(split.lines, { yPercent: 108 });
            },
            play: () => split && void gsap.to(split.lines, { yPercent: 0, duration: 0.9, ease: "power4.out", stagger: 0.1, onComplete: done }),
            finish: done,
          }),
        );
      });

      return () => stops.forEach((s) => s());
    },
    { scope: root },
  );
  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
