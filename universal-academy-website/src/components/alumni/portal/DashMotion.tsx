"use client";

import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";

/**
 * Choreography for the portal home, in direction A's language (expo.out, clip-path wipes, blur-to-sharp letters).
 *
 *  - Headline: SplitText words wipe in with a clip-path inset, letters rise from blur (desktop); a plain rise on phones.
 *  - Batch numeral: the outline stroke draws on, then a faint fill.
 *  - Orbit: ring lines draw, nodes fly out from the centre into their orbits (tweens --r), then the CSS drift runs.
 *  - Tiles: clip-path "inset(… round 36px)" opens, children rise in a stagger. Tiles below the fold wait for ScrollTrigger.
 *  - Ticket stub slides in like it is being torn off; countdown digits roll; seat meter fills.
 *  - Numbers marked [data-count] count up. Map land ripples out from your city; pins pop; arcs draw.
 *  - Deck cards fan out and settle. Ticker items slide up through a mask. Photo clip-reveals before its Ken Burns.
 *
 * Content is in the server HTML; `.ob-arm` hides the animated parts only until this runs (with a CSS failsafe).
 * Reduced motion: everything is shown in its final state and nothing moves. Only transforms, opacity, clip-path
 * and the SVG stroke/attr tweens are animated; blur letters and the land ripple are desktop-only.
 */
export default function DashMotion({ className, children }: { className?: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const reduced = prefersReducedMotion();
      el.dataset.ready = "1";
      if (reduced) return;

      const q = gsap.utils.selector(el);
      const E = "expo.out";

      /* ───── count-ups ───── */
      const countUp = (scope: Element, delay = 0) => {
        scope.querySelectorAll<HTMLElement>("[data-count]").forEach((n) => {
          const to = Number(n.dataset.count);
          if (!Number.isFinite(to) || to === 0) return;
          const o = { v: 0 };
          n.textContent = "0";
          gsap.to(o, { v: to, duration: 1.6, delay, ease: "power3.out", onUpdate: () => (n.textContent = String(Math.round(o.v))) });
        });
      };

      /* ───── hero ───── */
      const hero = q(".ob-hero")[0];
      const htl = gsap.timeline({ defaults: { ease: E } });
      htl.fromTo(hero, { clipPath: "inset(4% 3% 4% 3% round 36px)", autoAlpha: 0 }, { clipPath: "inset(0% 0% 0% 0% round 28px)", autoAlpha: 1, duration: 1.4, clearProps: "clipPath" }, 0);
      htl.from(q(".ob-hero .al-eyebrow"), { autoAlpha: 0, y: 20, duration: 1 }, 0.2);

      const mm = gsap.matchMedia();
      mm.add(
        { desk: "(min-width: 768px)", phone: "(max-width: 767px)" },
        (ctx) => {
          const { desk } = ctx.conditions as { desk: boolean };
          const hello = q(".ob-hello")[0];
          if (hello) {
            const split = SplitText.create(hello, { type: "words,chars", wordsClass: "ob-w", charsClass: "ob-ch" });
            if (desk) {
              htl.fromTo(split.words, { clipPath: "inset(-10% 100% -25% -6%)" }, { clipPath: "inset(-10% -6% -25% -6%)", duration: 1.5, stagger: 0.12, clearProps: "clipPath" }, 0.3);
              htl.fromTo(split.chars, { yPercent: 70, autoAlpha: 0, filter: "blur(8px)" }, { yPercent: 0, autoAlpha: 1, filter: "blur(0px)", duration: 1.2, stagger: 0.022 }, 0.3);
            } else {
              htl.from(split.words, { yPercent: 60, autoAlpha: 0, duration: 1.1, stagger: 0.08 }, 0.3);
            }
            return () => split.revert();
          }
        },
        el,
      );

      const numeral = el.querySelector<SVGTextElement>(".ob-years__svg text");
      if (numeral) {
        htl.fromTo(numeral, { strokeDashoffset: 620, fillOpacity: 0 }, { strokeDashoffset: 0, duration: 2.2, ease: "power2.inOut" }, 0.6);
        htl.to(numeral, { fillOpacity: 0.12, duration: 1 }, 2.4);
      }
      htl.from(q(".ob-years p, .ob-chips li, .ob-hero__cta > *"), { autoAlpha: 0, y: 34, duration: 1.2, stagger: 0.08 }, 0.9);
      htl.add(() => countUp(q(".ob-chips")[0] ?? el), 1.1);

      /* orbit */
      htl.fromTo(q(".ob-orbit__line"), { strokeDasharray: "0 400", autoAlpha: 0 }, { strokeDasharray: "400 0", autoAlpha: 1, duration: 1.8, stagger: 0.15, ease: "power2.inOut" }, 0.4);
      htl.set(q(".ob-orbit__line--0"), { clearProps: "strokeDasharray" }, 2.6);
      htl.from(q(".ob-core__in"), { scale: 0.4, autoAlpha: 0, duration: 1.2, ease: "back.out(1.6)", clearProps: "transform" }, 0.5);
      q(".ob-ring").forEach((ring, i) => {
        const nodes = ring.querySelectorAll<HTMLElement>(".ob-node");
        if (!nodes.length) return;
        // CSS variables need an explicit end value (a `from` tween can't read --r back reliably).
        htl.fromTo(nodes, { "--r": 0, autoAlpha: 0 }, { "--r": (_: number, n: HTMLElement) => Number(n.dataset.r), autoAlpha: 1, duration: 1.6, stagger: 0.06, ease: E }, 0.8 + i * 0.25);
      });
      htl.from(q(".ob-orbit__foot > *"), { autoAlpha: 0, y: 14, duration: 1, stagger: 0.1 }, 1.6);

      /* ───── tiles ───── */
      const tiles = q(".ob-tile");
      gsap.set(tiles, { clipPath: "inset(10% 6% 10% 6% round 36px)", autoAlpha: 0 });
      const inner = (t: Element) => t.querySelectorAll(":scope > *:not(.ob-memory__img):not(.ob-ticket__stub)");

      const reveal = (t: HTMLElement, delay: number) => {
        const tl = gsap.timeline({ delay, defaults: { ease: E } });
        tl.to(t, { clipPath: "inset(0% 0% 0% 0% round 24px)", autoAlpha: 1, duration: 1.3, clearProps: "clipPath" }, 0);
        tl.from(inner(t), { y: 34, autoAlpha: 0, duration: 1.1, stagger: 0.08 }, 0.15);
        tl.add(() => countUp(t), 0.3);

        if (t.classList.contains("ob-ticket")) {
          tl.from(t.querySelector(".ob-ticket__stub"), { xPercent: 40, rotation: 4, autoAlpha: 0, duration: 1.2, transformOrigin: "0% 100%" }, 0.35);
          tl.from(t.querySelectorAll(".al-count__v"), { yPercent: 110, duration: 1, stagger: 0.07, ease: "power4.out" }, 0.45);
          tl.from(t.querySelector(".al-seats span"), { scaleX: 0, transformOrigin: "0% 50%", duration: 1.4, ease: "power3.inOut" }, 0.6);
          tl.from(t.querySelector(".ob-ticket__day"), { yPercent: 40, autoAlpha: 0, duration: 1.2 }, 0.2);
        }
        if (t.classList.contains("ob-memory")) {
          tl.fromTo(t.querySelector(".ob-memory__img"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut", clearProps: "clipPath" }, 0);
        }
        if (t.classList.contains("ob-foot")) {
          tl.fromTo(t.querySelector(".ob-meter__fg"), { strokeDasharray: "0 264" }, { strokeDasharray: (t.querySelector(".ob-meter__fg") as SVGElement | null)?.getAttribute("stroke-dasharray") ?? "0 264", duration: 1.6, ease: "power3.out" }, 0.3);
        }
        if (t.classList.contains("ob-decktile")) {
          const cards = t.querySelectorAll<HTMLElement>(".ob-card");
          tl.from(cards, { rotation: (i: number) => [-9, 0, 9][i] ?? 0, x: (i: number) => [-46, 0, 46][i] ?? 0, y: 26, duration: 1.3, ease: "elastic.out(1, 0.75)", stagger: 0.05, clearProps: "transform,rotate,translate" }, 0.3);
        }
        if (t.classList.contains("ob-achtile")) {
          tl.from(t.querySelectorAll(".ob-tick__item"), { yPercent: 100, autoAlpha: 0, duration: 1, stagger: 0.07 }, 0.3);
        }
        if (t.classList.contains("ob-jobstile")) {
          tl.from(t.querySelectorAll(".ob-job"), { x: 60, autoAlpha: 0, duration: 1.1, stagger: 0.07 }, 0.25);
        }
        if (t.classList.contains("ob-maptile")) {
          const ripple = t.querySelector<SVGCircleElement>(".ob-map__ripple");
          if (ripple) tl.fromTo(ripple, { attr: { r: 0 } }, { attr: { r: Number(ripple.dataset.max ?? 900) }, duration: 2.4, ease: "power2.out" }, 0.1);
          tl.from(t.querySelectorAll(".ob-map__pins > g, .ob-map__home, .ob-map__home-ring"), { scale: 0, transformOrigin: "50% 50%", duration: 0.9, stagger: 0.08, ease: "back.out(2.4)" }, 0.6);
          tl.fromTo(t.querySelectorAll(".ob-map__arcs path"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, stagger: 0.1, ease: "power2.inOut" }, 0.7);
          tl.from(t.querySelectorAll(".ob-map__list li"), { autoAlpha: 0, y: 12, duration: 0.8, stagger: 0.05 }, 0.9);
        }
      };

      // Above the fold: in order after the hero. Below: as they scroll in.
      const fold = window.innerHeight * 0.92;
      let k = 0;
      tiles.forEach((t) => {
        if (t.getBoundingClientRect().top < fold) reveal(t as HTMLElement, 0.7 + k++ * 0.1);
        else ScrollTrigger.create({ trigger: t, start: "top 90%", once: true, onEnter: () => reveal(t as HTMLElement, 0) });
      });
      ScrollTrigger.refresh();
    },
    { scope: root },
  );

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
