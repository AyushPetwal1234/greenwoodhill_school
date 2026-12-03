"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/gsap";

/**
 * Page-wide ambient motion, all cheap (transform / opacity / clip-path only):
 * - a hairline gold scroll-progress rule at the very top,
 * - curtain reveals for every `[data-reveal]` element as it enters (gold bar wipe + photo settle),
 * - a soft gold ripple wherever a button is pressed.
 * Elements are only armed (hidden) after mount and only if they start below the fold,
 * so content is always visible without JS.
 */
export default function Ambient() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = prefersReducedMotion();

    // progress rule: one rAF per scroll, scaleX only
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        if (bar.current) bar.current.style.transform = `scaleX(${h > 0 ? window.scrollY / h : 0})`;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // reveals: the clipped element itself has no visible area, so watch its (unclipped) parent
    let io: IntersectionObserver | null = null;
    if (!reduce) {
      const groups = new Map<Element, HTMLElement[]>();
      document.querySelectorAll<HTMLElement>(".dir-c [data-reveal]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.92) return; // already on screen: leave visible
        const parent = el.parentElement ?? el;
        const list = groups.get(parent) ?? [];
        el.style.transitionDelay = `${(list.length % 4) * 90}ms`;
        el.style.setProperty("--scan", `${Math.round(r.height)}px`);
        el.classList.add("is-armed");
        list.push(el);
        groups.set(parent, list);
      });
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            groups.get(e.target)?.forEach((el) => el.classList.add("is-in"));
            io?.unobserve(e.target);
          });
        },
        { rootMargin: "0px 0px -10% 0px", threshold: 0 },
      );
      groups.forEach((_, parent) => io!.observe(parent));
    }

    // pre-warm: on desktop, once the page is idle, quietly start loading the remaining lazy photos
    // a few at a time, so nothing pops in while a pinned or sliding scene moves past
    let warmTimer = 0;
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (desktop && !conn?.saveData) {
      // skip images hidden at this breakpoint (display: none → no offsetParent)
      const queue = Array.from(document.querySelectorAll<HTMLImageElement>('.dir-c img[loading="lazy"]')).filter((im) => im.offsetParent !== null);
      const pump = () => {
        queue.splice(0, 4).forEach((im) => (im.loading = "eager"));
        if (queue.length) warmTimer = window.setTimeout(pump, 350);
      };
      warmTimer = window.setTimeout(pump, 3000);
    }

    // ripple on press
    const onDown = (e: PointerEvent) => {
      if (reduce) return;
      const t = (e.target as HTMLElement).closest<HTMLElement>(".c-btn, .c-round, .c-tab, .c-sh__qa-item, .c-dbc, .c-fac");
      if (!t) return;
      const r = t.getBoundingClientRect();
      const s = document.createElement("span");
      s.className = "c-ripple";
      const d = Math.max(r.width, r.height) * 2;
      s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      t.appendChild(s);
      window.setTimeout(() => s.remove(), 750);
    };
    document.addEventListener("pointerdown", onDown);

    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(warmTimer);
      io?.disconnect();
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div className="c-progress" aria-hidden>
      <div ref={bar} className="c-progress__bar" />
    </div>
  );
}
