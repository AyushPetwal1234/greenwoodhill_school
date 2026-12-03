"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { watch } from "./inview";

/** A number that counts up once when it scrolls in. The final value is in the HTML and is always restored. */
export default function Counter({ value, suffix = "", format = true }: { value: number; suffix?: string; format?: boolean }) {
  const el = useRef<HTMLSpanElement>(null);
  const fmt = (n: number) => (format ? Math.round(n).toLocaleString("en-IN") : String(Math.round(n)));
  useGSAP(
    () => {
      const node = el.current;
      if (prefersReducedMotion() || !node) return;
      const o = { n: 0 };
      const final = () => {
        gsap.killTweensOf(o);
        node.textContent = fmt(value) + suffix;
      };
      return watch(node, {
        prepare: () => void (node.textContent = fmt(0) + suffix),
        play: () => void gsap.to(o, { n: value, duration: 1.4, ease: "power2.out", onUpdate: () => void (node.textContent = fmt(o.n) + suffix), onComplete: final }),
        finish: final,
      });
    },
    { scope: el },
  );
  return (
    <span ref={el}>
      {fmt(value)}
      {suffix}
    </span>
  );
}
