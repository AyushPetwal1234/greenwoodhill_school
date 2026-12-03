"use client";

import { useRef } from "react";
import Creds from "../shared/Creds";
import Ctas from "../shared/Ctas";
import PhotoReel from "../shared/PhotoReel";
import { gsap, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import { school } from "@/content/school";
import "./e4.css";

const STATEMENT = `${school.name} is a ${school.board} school at Mothrowala, ${school.city}, teaching children from ${school.grades} since ${school.founded.month} ${school.founded.year}.`;

const EASE_OUT = "expo.out";
const EASE_IO = "expo.inOut";

/** E4 · Split Wordmark. Two giant words flank a seed; the photographs grow out of it, the words travel to the corners. */
export default function Hero() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const q = <T extends Element>(s: string) => el.querySelector(s) as T;
      const stage = q<HTMLElement>(".e4__stage");
      const film = q<HTMLElement>(".e4__film");
      const media = q<HTMLElement>(".e4__media");
      const w1 = q<HTMLElement>(".e4__w1");
      const w2 = q<HTMLElement>(".e4__w2");
      const info = q<HTMLElement>(".e4__info");
      const words = gsap.utils.toArray<HTMLElement>(".e4__st i", el);

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (still) {
        el.dataset.s = "done";
        gsap.set(words, { opacity: 1 });
        return;
      }

      const mm = gsap.matchMedia();
      mm.add(
        { phone: "(max-width: 640px)", wide: "(min-width: 641px)" },
        (ctx) => {
          const phone = !!ctx.conditions?.phone;
          const gut = parseFloat(getComputedStyle(el).getPropertyValue("--e4-gut")) || 16;
          const W = stage.clientWidth;
          const H = stage.clientHeight;
          const sw = phone ? 92 : Math.max(96, W * 0.075);
          const sh = phone ? 124 : Math.max(128, W * 0.1);
          // clip-path is driven through a plain object: browsers normalise inset() shorthands, which breaks string tweens.
          const clip = { t: (H - sh) / 2, x: (W - sw) / 2, r: 10 };
          const paint = () => {
            film.style.clipPath = `inset(${clip.t}px ${clip.x}px ${clip.t}px ${clip.x}px round ${clip.r}px)`;
          };

          // Where each word starts: flanking the seed (desktop) or stacked above/below it (phone).
          const r1 = w1.getBoundingClientRect();
          const r2 = w2.getBoundingClientRect();
          const s0 = stage.getBoundingClientRect();
          const mid = s0.top + H / 2;
          const y1 = phone ? mid - sh / 2 - 18 - r1.height - r1.top : mid - r1.height / 2 - r1.top;
          const y2 = phone ? mid + sh / 2 + 18 - r2.top : mid - r2.height / 2 - r2.top;

          // Split the two words into letters (masked) and keep the real text for screen readers.
          const splits = [w1, w2].map((w) => new SplitText(w, { type: "chars", mask: "chars", charsClass: "e4__ch" }));
          const chars = splits.flatMap((s) => s.chars as HTMLElement[]);

          el.dataset.s = "intro";
          gsap.set(film, { opacity: 1 });
          paint();
          gsap.set(media, { scale: 1.25 });
          gsap.set(w1, { y: y1 });
          gsap.set(w2, { y: y2 });
          gsap.set([w1, w2], { opacity: 1 });
          gsap.set(chars, { yPercent: 115 });
          gsap.set(info.children, { opacity: 0, y: 18 });

          const tl = gsap.timeline({ defaults: { overwrite: false } });
          tl.to(film, { opacity: 1, duration: 0.01 }, 0)
            .to(chars, { yPercent: 0, duration: 0.9, ease: EASE_OUT, stagger: { each: 0.035, from: "edges" } }, 0.1)
            .to(clip, { t: 0, x: 0, r: 0, duration: 1.15, ease: EASE_IO, onUpdate: paint }, 0.75)
            .to(media, { scale: 1, duration: 1.4, ease: "expo.out" }, 0.75)
            .to([w1, w2], { y: 0, duration: 1.15, ease: EASE_IO }, 0.75)
            .to(info.children, { opacity: 1, y: 0, duration: 0.7, ease: "power4.out", stagger: 0.09 }, 1.55);

          let scrollTl: gsap.core.Timeline | null = null;
          let lit: gsap.core.Tween | null = null;
          const buildScroll = () => {
            if (scrollTl) return;
            el.dataset.s = "done";
            const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--e-hdr")) || 64;
            const hdrPx = (document.querySelector(".e-header") as HTMLElement | null)?.offsetHeight ?? hdr;
            
            scrollTl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: { trigger: stage, start: `top top+=${hdrPx}`, end: "+=85%", pin: true, scrub: 0.6, anticipatePin: 1 },
            });
            scrollTl
              .to(info, { opacity: 0, y: -30, duration: 0.3 }, 0)
              .to([w1, w2], { opacity: 0, scale: 0.92, duration: 0.85 }, 0)
              .to(w1, { yPercent: -18, duration: 0.85 }, 0)
              .to(w2, { yPercent: 18, duration: 0.85 }, 0)
              .to(clip, { t: gut, x: gut, r: 22, duration: 1, onUpdate: paint }, 0)
              .to(media, { scale: 1.12, duration: 1 }, 0);
            // Statement: created after the pin so it is measured with the pin's scroll distance. Words light up with scroll.
            lit = gsap.to(words, {
              opacity: 1,
              ease: "none",
              stagger: 0.12,
              scrollTrigger: { trigger: ".e4__st", start: "top 85%", end: "bottom 80%", scrub: true },
            });
            ScrollTrigger.refresh();
          };
          tl.eventCallback("onComplete", buildScroll);

          const skip = () => {
            if (tl.progress() < 1) tl.progress(1);
          };
          const evs = ["keydown", "pointerdown", "wheel", "touchstart"] as const;
          evs.forEach((e) => window.addEventListener(e, skip, { passive: true, once: true }));

          return () => {
            evs.forEach((e) => window.removeEventListener(e, skip));
            tl.kill();
            lit?.scrollTrigger?.kill();
            lit?.kill();
            scrollTl?.scrollTrigger?.kill();
            scrollTl?.kill();
            splits.forEach((s) => s.revert());
          };
        },
      );

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh, { once: true });
      return () => window.removeEventListener("load", refresh);
    },
    { scope: root },
  );

  return (
    <section ref={root} className="e4" data-s="intro" aria-label={school.fullName}>
      <div className="e4__stage">
        <div className="e4__film">
          <div className="e4__media">
            <PhotoReel />
          </div>
          <div className="e4__shade" />
        </div>

        <h1 className="e4__words" aria-label={school.name}>
          <span className="e4__w e4__w1" aria-hidden="true">GREENWOOD</span>
          <span className="e4__w e4__w2" aria-hidden="true">HILLS</span>
        </h1>

        <div className="e4__info">
          <p className="e4__tag" data-line>
            <span>Dedicated</span>
            <span>to excellence.</span>
          </p>
          <Ctas tone="dark" className="e4__ctas" />
          <Creds className="e4__creds" />
        </div>
      </div>

      <div className="e4__statement">
        <p className="e4__st" aria-label={STATEMENT}>
          {STATEMENT.split(" ").map((w, i) => (
            <span key={i} aria-hidden="true">
              <i>{w}</i>{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
