"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import Cursor from "@/components/shared/cursor/Cursor";
import type { Theme } from "./themes";

/**
 * All dashboard motion, in A's vocabulary (expo.out, clip-path wipes, SplitText, ScrollTrigger):
 *  - greeting: character rise with blur-to-sharp under a clip wipe
 *  - tiles: clip-path "inset(… round)" opening + children rising in a stagger, as they scroll in
 *  - day dial: arcs draw in sequence, needle sweeps from the first bell to now
 *  - numbers count up, rolling digits spin, heatmap cells ripple in, the bus glides to its place
 *  - ambient mist and a light sweep behind the grid, only while on screen
 * The server HTML is the final state. `sx-pre` on the root (CSS only, and only when motion is allowed) hides
 * what is about to animate until this takes over; a CSS failsafe shows it anyway after 2.5 s.
 * With reduced motion nothing here runs.
 */
const MAGNETIC = ".sx-k, .sx-btn--solid, .sx-icon-btn";
const SPOT = ".sx-tile";


export default function DashMotion({ theme, root }: { theme: Theme; root: string }) {
  const amb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = amb.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle("is-on", e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useGSAP(() => {
    const host = document.querySelector<HTMLElement>(root);
    if (!host) return;
    if (prefersReducedMotion()) {
      host.classList.remove("sx-pre");
      return;
    }
    const q = gsap.utils.selector(host);
    const E = "expo.out";
    const once = (trigger: Element, start = "top 90%") => ({ trigger, start, once: true });

    /* greeting */
    const title = q(".sx-hello__title")[0];
    const mm = gsap.matchMedia();
    if (title) {
      const split = SplitText.create(title, { type: "words,chars", charsClass: "sx-ch" });
      gsap.fromTo(title, { clipPath: "inset(-30% 100% -40% -4%)" }, { clipPath: "inset(-30% -4% -40% -4%)", duration: 1.6, ease: E, delay: 0.1, clearProps: "clipPath" });
      mm.add(
        { wide: "(min-width: 760px)", narrow: "(max-width: 759px)" },
        (ctx) => {
          const wide = ctx.conditions?.wide;
          gsap.from(split.chars, { yPercent: 80, autoAlpha: 0, filter: wide ? "blur(8px)" : "none", duration: 1.3, ease: E, stagger: 0.018, delay: 0.15, clearProps: "filter" });
        },
      );
    }
    gsap.from(q(".sx-hello > :not(.sx-hello__title-wrap)"), { autoAlpha: 0, y: 34, duration: 1.3, ease: E, stagger: 0.08, delay: 0.3 });
    gsap.from(q(".sx-stat"), { autoAlpha: 0, y: 34, duration: 1.2, ease: E, stagger: 0.08, delay: 0.45 });

    /* tiles: clip open + children stagger, batched as they scroll in */
    const tiles = q(".sx-tile");
    tiles.forEach((t) => {
      const rad = getComputedStyle(t).borderTopLeftRadius || "24px";
      gsap.set(t, { clipPath: `inset(7% 5% 12% 5% round 36px)`, autoAlpha: 0 });
      t.dataset.rad = rad;
      gsap.set(t.children, { autoAlpha: 0, y: 34 });
    });
    ScrollTrigger.batch(tiles, {
      start: "top 92%",
      once: true,
      onEnter: (batch) =>
        batch.forEach((t, i) => {
          const el = t as HTMLElement;
          gsap.to(el, { clipPath: `inset(0% 0% 0% 0% round ${el.dataset.rad})`, autoAlpha: 1, duration: 1.5, ease: E, delay: i * 0.1, clearProps: "clipPath" });
          gsap.to(el.children, { autoAlpha: 1, y: 0, duration: 1.3, ease: E, stagger: 0.08, delay: 0.12 + i * 0.1, clearProps: "transform" });
        }),
    });
    host.classList.remove("sx-pre");

    /* day dial */
    const dial = q(".sx-dial__svg")[0];
    if (dial) {
      gsap.fromTo(q(".sx-seg__arc"), { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 1.1, ease: "expo.inOut", stagger: 0.07, delay: 0.35 });
      gsap.from(q(".sx-seg__n, .sx-dial__hour, .sx-dial__minor, .sx-dial__end"), { autoAlpha: 0, duration: 0.8, stagger: 0.02, delay: 0.8 });
      gsap.from(q(".sx-seg__glow"), { autoAlpha: 0, duration: 1.2, delay: 1.4 });
      const needle = q(".sx-needle__in")[0];
      const a = Number(needle?.getAttribute("data-a") ?? 0);
      if (needle) gsap.from(needle, { rotation: -140 - a, svgOrigin: "220 220", duration: 2.2, ease: "expo.inOut", delay: 0.4 });
      gsap.from(q(".sx-dial__core > *"), { autoAlpha: 0, y: 16, duration: 1.1, ease: E, stagger: 0.08, delay: 1.2 });
    }

    /* count-ups: tween a number and write the registered integer --n */
    q(".sx-num__v").forEach((el) => {
      const n = Number(el.dataset.n) || 0;
      const o = { v: 0 };
      el.classList.add("is-counting");
      el.style.setProperty("--n", "0");
      gsap.to(o, {
        v: n,
        duration: 1.8,
        ease: "expo.out",
        scrollTrigger: once(el, "top 95%"),
        onUpdate: () => el.style.setProperty("--n", String(Math.round(o.v))),
        onComplete: () => el.classList.remove("is-counting"),
      });
    });

    /* rolling digits */
    q(".sx-roll").forEach((r) => {
      gsap.from(r.querySelectorAll(".sx-roll__strip"), { y: 0, duration: 2, ease: "expo.out", stagger: 0.12, scrollTrigger: once(r), clearProps: "transform" });
    });

    /* attendance ripple */
    const cells = q(".sx-heat__grid .sx-cell");
    if (cells.length)
      gsap.from(cells, {
        scale: 0.2,
        autoAlpha: 0,
        duration: 0.7,
        ease: "back.out(2)",
        stagger: { grid: "auto", from: "start", amount: 1.2 },
        scrollTrigger: once(q(".sx-heat__grid")[0]),
      });
    /* arcs that draw on: .sx-draw with data-len = its dash length (in pathLength units) */
    q(".sx-draw").forEach((p) => {
      const len = Number(p.getAttribute("data-len") ?? 1);
      gsap.fromTo(p, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: 2.2, ease: "expo.inOut", delay: 0.4, scrollTrigger: once(p, "top 95%") });
    });

    /* bus glides to its place; route fills behind it */
    q(".sx-bus__rail").forEach((r) => gsap.from(r, { x: 0, y: 0, duration: 2.4, ease: "expo.out", scrollTrigger: once(r), clearProps: "transform" }));
    q(".sx-bus__done").forEach((r) => {
      const across = r.offsetWidth >= r.offsetHeight;
      gsap.from(r, { [across ? "scaleX" : "scaleY"]: 0, duration: 2.4, ease: "expo.out", scrollTrigger: once(r), clearProps: "transform" });
    });

    /* exam year and fees */
    q(".sx-year").forEach((y) => gsap.from(y.querySelectorAll(".sx-year__i"), { autoAlpha: 0, y: 20, duration: 1, ease: E, stagger: 0.08, scrollTrigger: once(y) }));
    q(".sx-fees__bar").forEach((b) => gsap.from(b.children, { scaleX: 0, transformOrigin: "0 50%", duration: 1.2, ease: E, stagger: 0.12, scrollTrigger: once(b), clearProps: "transform" }));

    return () => {
      mm.revert();
      // put the real numbers back (React owns --n; StrictMode re-runs this effect in dev)
      q(".sx-num__v").forEach((el) => {
        el.classList.remove("is-counting");
        el.style.setProperty("--n", el.dataset.n ?? "0");
      });
    };
  }, []);

  return (
    <>
      <div ref={amb} className="sx-amb" aria-hidden>
        <span className="sx-amb__m sx-amb__m1" />
        <span className="sx-amb__m sx-amb__m2" />
        <span className="sx-amb__m sx-amb__m3" />
        <span className="sx-amb__sweep" />
      </div>
      {/* Direction A's layout already runs the cursor engine (with these selectors added there). */}
      {theme !== "a" && <Cursor skin={theme} magnetic={MAGNETIC} spot={SPOT} />}
    </>
  );
}
