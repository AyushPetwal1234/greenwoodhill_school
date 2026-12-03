"use client";

import { useEffect, useRef } from "react";
import { gsap, SplitText } from "@/lib/gsap";
import { useLenis } from "@/components/shared/SmoothScroll";
import { img } from "@/content/media";
import type BookScene from "./book/scene";

declare global {
  interface Window {
    __uaBook?: BookScene;
  }
}
import { GREEN_PATH, ORANGE_PATH, PAGES_PATH, VB, shieldPoints } from "./shield";

export const SEEN_KEY = "ua-e-seen";
const poster = img("film-campus-2");
const HOLE = `M${shieldPoints().map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

/** The layout reads this session cookie: no cookie yet = first visit, so it renders .dir-e[data-e-intro="1"] and the paper overlay shows from first paint. */

/**
 * Startup (first visit per session, 2 s): on paper white the logo's shield draws on, opens like a book with the
 * school film showing through it, then travels and scales onto the hero's film shield (or the header mark on inner
 * pages) while the page content rises in. Repeat visits and inner pages get a short 0.5 s entrance only.
 * Transform / opacity / clip only. Skipped for reduced motion.
 */
export default function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const lenis = useLenis();

  useEffect(() => {
    const html = document.querySelector<HTMLElement>(".dir-e")!;
    const doc = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: (() => void)[] = [];
    let cancelled = false;

    const q = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));
    const title = document.querySelector<HTMLElement>(".hero__title, .sub-hero h1");
    const rest = q(".hero__copy .hb__panel[data-on] > *:not(.hero__title), .hero__copy > .hero__chips, .sub-hero__in > *:not(h1)");
    const chrome = q(".e-top__in, .e-header__logo, .e-nav a, .e-header__act > *");

    const finish = () => {
      html.setAttribute("data-e-intro", "done");
      doc.style.overflow = "";
      lenis?.start();
      gsap.set([title, ...rest, ...chrome].filter(Boolean), { clearProps: "opacity,visibility,transform" });
    };

    /** Page content entrance. `fast` is the 0.5 s repeat-visit version. */
    const enter = (tl: gsap.core.Timeline, at: number, fast: boolean) => {
      const d = fast ? 0.5 : 1;
      if (title) {
        gsap.set(title, { visibility: "visible" });
        const split = SplitText.create(title, { type: "lines", mask: "lines" });
        tl.fromTo(split.lines, { yPercent: 108 }, { yPercent: 0, duration: 0.85 * d, ease: "power4.out", stagger: 0.12 * d }, at);
        tl.fromTo(title, { "--hl": 0 }, { "--hl": 1, duration: 0.8 * d, ease: "power2.inOut" }, at + 0.55 * d);
        cleanups.push(() => split.revert());
      }
      tl.fromTo(rest, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.65 * d, ease: "power3.out", stagger: 0.08 * d }, at + 0.1 * d);
      tl.fromTo(chrome, { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.55 * d, ease: "power3.out", stagger: 0.04 * d }, at);
    };

    const run = async () => {
      await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 200))]);
      if (cancelled) return;
      const first = html.getAttribute("data-e-intro") === "1" && !!root.current && !reduced;
      const tl = gsap.timeline({ onComplete: finish });
      cleanups.push(() => tl.kill());

      if (!first) {
        if (reduced) {
          finish();
          return;
        }
        gsap.set(chrome, { opacity: 0 });
        enter(tl, 0, true);
        return;
      }

      document.cookie = `${SEEN_KEY}=1; path=/; SameSite=Lax`;
      window.scrollTo(0, 0);
      doc.style.overflow = "hidden";
      lenis?.stop();
      const svgEl = svg.current!;
      const W = window.innerWidth;
      const H = window.innerHeight;
      svgEl.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const g = svgEl.querySelector<SVGGElement>(".pre-shield")!;
      const gGreen = svgEl.querySelector<SVGGElement>(".pre-green")!;
      const gOrange = svgEl.querySelector<SVGGElement>(".pre-orange")!;
      const hole = svgEl.querySelector<SVGPathElement>(".pre-hole")!;
      const draws = Array.from(svgEl.querySelectorAll<SVGPathElement>(".pre-draw"));
      const paper = root.current!.querySelector<HTMLElement>(".e-pre__paper")!;
      const word = root.current!.querySelector<HTMLElement>(".e-pre__word")!;
      const ssrMark = root.current!.querySelector<SVGSVGElement>(".e-pre__mark")!;

      // hand-off from the server-rendered CSS drawing: same place, same progress
      const R0 = ssrMark.getBoundingClientRect();
      const s0 = R0.height / VB.h;
      const cx = VB.w / 2;
      const cy = VB.h / 2;
      const offs = Array.from(ssrMark.querySelectorAll<SVGPathElement>(".pre-ssr-draw")).map((p) => Math.min(1, Math.max(0, parseFloat(getComputedStyle(p).strokeDashoffset) || 0)));
      gsap.set(g, { x: R0.left, y: R0.top, scale: s0, svgOrigin: "0 0", opacity: 1 });
      gsap.set(hole, { scaleY: 0.001, svgOrigin: `${cx} ${cy}` });
      gsap.set([gGreen, gOrange], { svgOrigin: `${cx} ${cy}` });
      draws.forEach((d, i) => gsap.set(d, { strokeDashoffset: offs[i] ?? 0 }));
      ssrMark.style.visibility = "hidden";

      // landing: on the pop-up book's cover (foil shield) when the 3D book is ready, else on the book's poster, else the header mark
      const frameEl = document.querySelector<HTMLElement>(".hb__frame");
      const logo = document.querySelector<HTMLElement>(".e-header__logo img");
      const land = { m: [1, 0, 0, 1, 0, 0] as number[], cover: false };
      const measure = () => {
        const b = window.__uaBook;
        if (frameEl && b?.ready && b.spread === -1) {
          // exact: the cover's emblem box projected from the 3D cover (position, size, rotation and perspective skew)
          const e = b.coverEmblem();
          land.m = [e.a, e.b, e.c, e.d, e.e, e.f];
          land.cover = true;
        } else if (frameEl) {
          const fr = frameEl.getBoundingClientRect();
          const h = fr.height * 0.5;
          const sc = h / VB.h;
          land.m = [sc, 0, 0, sc, fr.left + fr.width / 2 - (h * VB.w) / VB.h / 2, fr.top + fr.height / 2 - h / 2];
          land.cover = false;
        } else {
          const R = logo!.getBoundingClientRect();
          const sc = R.height / VB.h;
          land.m = [sc, 0, 0, sc, R.left, R.top];
          land.cover = false;
        }
      };
      measure();

      gsap.set(chrome, { opacity: 0 });
      gsap.set(rest, { opacity: 0 });
      const T1 = 0.85 * Math.max(0, ...offs);
      draws.forEach((d, i) => tl.to(d, { strokeDashoffset: 0, duration: Math.max(0.001, 0.8 * (offs[i] ?? 0)), ease: "power1.out" }, i * 0.1));
      const open = T1 + 0.45; // the wordmark has set in and been read
      tl.set(svgEl.querySelector(".pre-img"), { opacity: 1 }, open);
      tl.to(hole, { scaleY: 1, duration: 0.5, ease: "power3.out" }, open);
      tl.to(gGreen, { rotate: -8, y: -12, duration: 0.45, ease: "power3.out" }, open);
      tl.to(gOrange, { rotate: 8, y: 12, duration: 0.45, ease: "power3.out" }, open);
      tl.to(word, { opacity: 0, y: 14, duration: 0.35, ease: "power2.in" }, open + 0.1);
      // the book may finish loading while the shield is still drawing: measure again just before it travels
      tl.call(measure, [], open + 0.49);
      const prox = { p: 0 };
      const from = [s0, 0, 0, s0, R0.left, R0.top];
      tl.to(
        prox,
        {
          p: 1,
          duration: 0.75,
          ease: "power3.inOut",
          onUpdate: () => {
            const m = from.map((v, i) => v + (land.m[i] - v) * prox.p);
            g.setAttribute("transform", `matrix(${m.map((n) => n.toFixed(4)).join(",")})`);
          },
        },
        open + 0.5,
      );
      tl.call(() => {
        if (!land.cover) return;
        gsap.to(draws, { attr: { stroke: "#ecd596" }, duration: 0.5 });
        gsap.to(svgEl.querySelector(".pre-img"), { opacity: 0, duration: 0.4 });
      }, [], open + 0.6);
      tl.to([gGreen, gOrange], { rotate: 0, y: 0, duration: 0.5, ease: "power2.out" }, open + 0.6);
      // the paper stays until the shield sits on the cover's emblem, then the foil takes over
      tl.to(paper, { opacity: 0, duration: 0.4, ease: "power1.out" }, open + 1.2);
      enter(tl, open + 1.1, false);
      tl.to(g, { opacity: 0, duration: 0.35, ease: "power1.out" }, open + 1.3);
      tl.call(() => html.setAttribute("data-e-intro", "done"), [], open + 1.55);
      tl.to(root.current, { opacity: 0, duration: 0.15, ease: "none" }, open + 1.6);
      tl.set(root.current, { display: "none" }, open + 1.8);
      // The whole first-visit sequence (about 3 s at natural speed) is played at 3x, so the overlay is gone in about 1.2 s.
      tl.timeScale(3);
    };
    run();

    const fail = window.setTimeout(() => {
      if (html.getAttribute("data-e-intro") === "1") finish();
    }, 5000);
    return () => {
      cancelled = true;
      window.clearTimeout(fail);
      cleanups.forEach((c) => c());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const green = (
    <path className="pre-ssr-draw" d={GREEN_PATH} pathLength={1} stroke="#007046" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="1" strokeDashoffset="1" />
  );
  return (
    <div ref={root} className="e-pre" aria-hidden>
      <div className="e-pre__paper" />
      <div className="e-pre__ssr">
        <svg className="e-pre__mark" viewBox={`0 0 ${VB.w} ${VB.h}`} fill="none">
          {green}
          <path className="pre-ssr-draw pre-ssr-draw--o" d={ORANGE_PATH} pathLength={1} stroke="#fd4c0e" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="1" strokeDashoffset="1" />
          <path className="pre-ssr-draw pre-ssr-draw--p" d={PAGES_PATH} pathLength={1} stroke="#fd4c0e" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="1" strokeDashoffset="1" />
        </svg>
        <div className="e-pre__word">
          {/* the wordmark half of the stacked lock-up: GREENWOOD HILLS SCHOOL, DEHRADUN */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/v2/lockup-stacked.svg" alt="" width={314} height={338} />
        </div>
      </div>
      <svg ref={svg} className="e-pre__svg" viewBox="0 0 390 844" preserveAspectRatio="none">
        <defs>
          <clipPath id="e-pre-clip">
            <path className="pre-hole" d={HOLE} />
          </clipPath>
        </defs>
        <g className="pre-shield" opacity="0">
          <g className="pre-img" clipPath="url(#e-pre-clip)" opacity="0">
            <image href={`/_next/image?url=${encodeURIComponent(poster.src)}&w=640&q=85`} x="0" y="0" width={VB.w} height={VB.h} preserveAspectRatio="xMidYMid slice" />
          </g>
          <g className="pre-green">
            <path className="pre-draw" d={GREEN_PATH} pathLength={1} stroke="#007046" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="1" strokeDashoffset="1" />
          </g>
          <g className="pre-orange">
            <path className="pre-draw" d={ORANGE_PATH} pathLength={1} stroke="#fd4c0e" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="1" strokeDashoffset="1" />
            <path className="pre-draw" d={PAGES_PATH} pathLength={1} stroke="#fd4c0e" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="1" strokeDashoffset="1" />
          </g>
        </g>
      </svg>
    </div>
  );
}
