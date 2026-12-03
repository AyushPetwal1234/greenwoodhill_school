"use client";

import { useEffect, useRef } from "react";
import Creds from "../shared/Creds";
import Ctas from "../shared/Ctas";
import Headline from "../shared/Headline";
import { useHero } from "../shared/useHero";
import { archivo } from "./fonts";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import PhotoReel from "../shared/PhotoReel";
import { school } from "@/content/school";
import "./e6.css";


/** Where the word sits and which point of it the camera flies into. Filled by layout(), read by the timeline. */
type Geo = { w: number; h: number; x: number; base: number; fs: number; ox: number; oy: number; scale: number };

/**
 * E6 · Through the Letters. A solid green field with the word GREENWOOD cut out of it: the campus film plays
 * inside the letterforms. On scroll the hero pins and the letters scale up around one stem until the film fills the screen.
 */
export default function Hero() {
  const root = useHero<HTMLElement>();
  const slot = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  // Layout of the word, intro and the scroll fly-through.
  useEffect(() => {
    const el = root.current;
    const sv = svg.current;
    const sl = slot.current;
    if (!el || !sv || !sl) return;
    const q = <T extends Element>(s: string) => sv.querySelector(s) as T;
    const hole = q<SVGGElement>("#e6-hole-g");
    const edge = q<SVGGElement>("#e6-edge-g");
    const word = q<SVGTextElement>("#e6-hole-t");
    const edgeT = q<SVGTextElement>("#e6-edge-t");
    const clip = q<SVGRectElement>("#e6-clip-r");
    const veil = q<SVGRectElement>("#e6-veil");
    const mask = q<SVGMaskElement>("#e6-hole");
    const maskBg = q<SVGRectElement>("#e6-mask-bg");
    const still = prefersReducedMotion();
    const geo: Geo = { w: 0, h: 0, x: 0, base: 0, fs: 100, ox: 0, oy: 0, scale: 30 };
    const cv = document.createElement("canvas").getContext("2d");

    const apply = (s: number) => {
      const t = `translate(${geo.ox} ${geo.oy}) scale(${s}) translate(${-geo.ox} ${-geo.oy})`;
      hole.setAttribute("transform", t);
      edge.setAttribute("transform", t);
    };

    const layout = () => {
      const r = el.getBoundingClientRect();
      const sr = sl.getBoundingClientRect();
      const word0 = el.dataset.word ?? "GREENWOOD";
      const phone = window.innerWidth <= 640;
      const txt = phone ? "GHS" : word0;
      geo.w = Math.round(r.width);
      geo.h = Math.round(r.height);
      sv.setAttribute("viewBox", `0 0 ${geo.w} ${geo.h}`);
      sv.setAttribute("width", String(geo.w));
      sv.setAttribute("height", String(geo.h));
      [mask, maskBg].forEach((m) => {
        m.setAttribute("width", String(geo.w));
        m.setAttribute("height", String(geo.h));
      });
      veil.setAttribute("width", String(geo.w));
      veil.setAttribute("height", String(geo.h));
      [word, edgeT].forEach((t) => (t.textContent = txt));
      // natural width at 100px, cap height from a canvas probe
      word.setAttribute("font-size", "100");
      word.removeAttribute("textLength");
      const adv = word.getComputedTextLength() || 100;
      let cap = 70;
      if (cv) {
        cv.font = `900 100px ${getComputedStyle(word).fontFamily}`;
        cap = cv.measureText("H").actualBoundingBoxAscent || 70;
      }
      const width = sr.width;
      const fs = (width / adv) * 100;
      const capPx = (cap / 100) * fs;
      sl.style.setProperty("--ar", String(width / capPx));
      const sr2 = sl.getBoundingClientRect();
      geo.fs = fs;
      geo.x = sr2.left - r.left;
      geo.base = sr2.top - r.top + sr2.height;
      [word, edgeT].forEach((t) => {
        t.setAttribute("x", String(geo.x));
        t.setAttribute("y", String(geo.base));
        t.setAttribute("font-size", String(fs));
        t.setAttribute("textLength", String(width));
        t.setAttribute("lengthAdjust", "spacing");
      });
      clip.setAttribute("x", String(geo.x - 4));
      clip.setAttribute("y", "0");
      clip.setAttribute("height", String(geo.h));
      // fly-through point: the centre of the N (its diagonal, GREENWOOD) or the left stem of the H (GHS)
      const idx = phone ? 1 : 4;
      const ext = word.getExtentOfChar(idx);
      const stem = fs * (phone ? 0.2 : 0.26);
      geo.ox = phone ? ext.x + stem * 0.5 + fs * 0.03 : ext.x + ext.width / 2;
      geo.oy = geo.base - capPx / 2;
      geo.scale = (geo.w / stem) * 1.35;
    };

    layout();
    const full = () => clip.setAttribute("width", String(geo.w));
    const fontsReady = document.fonts?.ready ?? Promise.resolve();

    // Reduced motion: the settled first screen, nothing moves.
    if (still) {
      fontsReady.then(() => {
        layout();
        full();
      });
      const onR = () => {
        layout();
        full();
      };
      window.addEventListener("resize", onR);
      return () => window.removeEventListener("resize", onR);
    }

    const ctx = gsap.context(() => {
      const p = { t: 0 };
      const end = el.querySelector(".e6__end");
      const first = el.querySelectorAll(".e6__fade");
      const media = el.querySelector(".e6__media");

      // Intro: outlines, then the letters fill left to right with film.
      const intro = gsap.timeline({ paused: true, defaults: { ease: "power3.inOut" } });
      intro.fromTo(edge, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power1.out" }, 0);
      intro.fromTo(clip, { attr: { width: 0 } }, { attr: { width: () => geo.w }, duration: 1.15 }, 0.35);

      const run = () => {
        layout();
        intro.play();
        const sk = () => intro.progress(1);
        const evs = ["keydown", "pointerdown", "wheel"] as const;
        evs.forEach((e) => window.addEventListener(e, sk, { passive: true, once: true }));
        window.setTimeout(() => evs.forEach((e) => window.removeEventListener(e, sk)), 2600);
      };
      fontsReady.then(run);

      // Scroll: pin, then fly into the I.
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: () => `top top+=${parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--e-hdr")) || 64}`,
          end: () => `+=${Math.round(window.innerHeight * 2.4)}`,
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      tl.fromTo(first, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -18, duration: 0.2, ease: "power2.in" }, 0);
      tl.to(edge, { opacity: 0, duration: 0.15 }, 0);
      tl.to(
        p,
        {
          t: 1,
          duration: 0.86,
          ease: "power2.inOut",
          onUpdate: () => apply(Math.pow(geo.scale, p.t)),
        },
        0.04,
      );
      tl.to(veil, { opacity: 0, duration: 0.2, ease: "power1.inOut" }, 0.72);
      tl.to(el.querySelector(".e6__shade"), { opacity: 1, duration: 0.14 }, 0.86);
      tl.to(media, { scale: 1.08, duration: 1, ease: "power1.inOut", transformOrigin: "50% 50%" }, 0);
      tl.fromTo(end, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: "power2.out" }, 0.86);
      tl.to({}, { duration: 0.0001 }, 1);

      const onResize = () => {
        layout();
        if (intro.progress() === 1) full();
        apply(Math.pow(geo.scale, p.t));
      };
      window.addEventListener("resize", onResize);
      fontsReady.then(() => ScrollTrigger.refresh());
      return () => window.removeEventListener("resize", onResize);
    }, el);
    return () => ctx.revert();
  }, [root]);

  return (
    <section ref={root} className={`mk e6 ${archivo.variable}`} aria-label={school.fullName} data-word="GREENWOOD">
      <div className="e6__media">
        <PhotoReel />
      </div>
      <i className="e6__shade" aria-hidden="true" />

      <svg ref={svg} className="e6__svg" viewBox="0 0 1440 800" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="e6-grad" cx="50%" cy="46%" r="75%">
            <stop offset="0" stopColor="#0d4a33" />
            <stop offset="1" stopColor="#062b1c" />
          </radialGradient>
          <clipPath id="e6-clip">
            <rect id="e6-clip-r" x="0" y="0" width="0" height="800" />
          </clipPath>
          <mask id="e6-hole" maskUnits="userSpaceOnUse" x="0" y="0" width="1440" height="800">
            <rect id="e6-mask-bg" x="0" y="0" width="1440" height="800" fill="#fff" />
            <g id="e6-hole-g">
              <text id="e6-hole-t" className="e6__word" fill="#000" clipPath="url(#e6-clip)">
                GREENWOOD
              </text>
            </g>
          </mask>
        </defs>
        <rect id="e6-veil" x="0" y="0" width="1440" height="800" fill="url(#e6-grad)" mask="url(#e6-hole)" />
        <g id="e6-edge-g">
          <text id="e6-edge-t" className="e6__word e6__edge" fill="none">
            GREENWOOD
          </text>
        </g>
      </svg>

      <div className="e6__body">
        <div className="e6__mid">
          <div ref={slot} className="e6__slot" />
          <p className="e6__sub e6__fade" data-in>
            <span className="e6__sub-d">Hills School · Dehradun</span>
            <span className="e6__sub-m">Greenwood Hills School · Dehradun</span>
          </p>
        </div>
        <div className="e6__low e6__fade">
          <Headline className="e6__tag" />
          <Ctas tone="dark" className="e6__ctas" />
          <Creds className="e6__creds" />
        </div>
      </div>

      <div className="e6__end">
        <p className="e6__cap">
          Mothrowala, {school.city} · since {school.founded.month} {school.founded.year}
        </p>
        <Ctas tone="dark" className="e6__ctas" />
      </div>
    </section>
  );
}
