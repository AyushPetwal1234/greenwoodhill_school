"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import Creds from "../shared/Creds";
import Ctas from "../shared/Ctas";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { img } from "@/content/media";
import PhotoReel from "../shared/PhotoReel";
import { school } from "@/content/school";
import "./e5.css";

/** Pill A: a slow crossfade of four real classroom and learning photographs. */
const LEARN = ["class-seniors", "kg-jars", "smartclass", "class-writing"].map((k) => img(k));
/** The hairline row under the sentence: four real photographs of the school. */
const STRIP = [
  { ...img("campus-main"), pos: "30% 80%" },
  { ...img("lab-chemistry"), pos: "50% 40%" },
  { ...img("library"), pos: "60% 50%" },
  { ...img("stage-wide"), pos: "50% 50%" },
];
/** The pill that grows to full screen: life outside the classroom, in the school's own photographs. */
const REEL = ["campus-sprint", "sport-hurdles", "field-dance", "sport-pyramid"];

type Box = { x: number; y: number; w: number; h: number };

function Word({ children }: { children: string }) {
  return (
    <span className="e5__w">
      <span className="e5__wi">{children}</span>
    </span>
  );
}

/** E5 · Inline Statement. One huge sentence with two pills inside it; the film pill grows to fill the screen on scroll. */
export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const q = <T extends Element>(s: string) => el.querySelector(s) as T;
    const qa = (s: string) => Array.from(el.querySelectorAll<HTMLElement>(s));
    const sentence = q<HTMLElement>(".e5__sentence");
    const lines = qa(".e5__line");
    const pills = qa(".e5__pill");
    const slot = q<HTMLElement>(".e5__pill--b");
    const film = q<HTMLElement>(".e5__film");
    const reduced = prefersReducedMotion();
    const hdr = parseFloat(getComputedStyle(el).getPropertyValue("--e-hdr")) || 64;
    let scrollTl: gsap.core.Timeline | null = null;
    let expanded = false;
    let introDone = false;

    /* ---- 1. fit: size the type so line 1 fills the width and line 2 is spread to match ---- */
    const measure = () => {
      const W = sentence.clientWidth;
      if (!W) return;
      const fs0 = parseFloat(getComputedStyle(q<HTMLElement>(".e5__h1")).fontSize) || 100;
      const saved = pills.map((p) => p.style.getPropertyValue("--k"));
      pills.forEach((p) => p.style.setProperty("--k", "1"));
      const g1 = parseFloat(getComputedStyle(el).getPropertyValue("--g")) || 0.2;
      const sums = lines.map((l) => Array.from(l.children).reduce((a, c) => a + c.getBoundingClientRect().width, 0) / fs0);
      pills.forEach((p, i) => (saved[i] ? p.style.setProperty("--k", saved[i]) : p.style.removeProperty("--k")));
      const R = Math.max(...sums) + 2 * g1;
      const fs = Math.floor((W / R) * 10) / 10;
      sentence.style.setProperty("--fs", `${fs}px`);
      lines.forEach((l, i) => l.style.setProperty("--gap", `${(R - sums[i]) / 2}em`));
    };

    /* ---- 2. the film layer follows the pill B slot (and later grows from it) ---- */
    const isMobile = () => window.matchMedia("(max-width: 700px)").matches;
    const rel = (n: HTMLElement): Box => {
      const r = n.getBoundingClientRect();
      const s = el.getBoundingClientRect();
      return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
    };
    let base: Box = { x: 0, y: 0, w: 0, h: 0 };
    const fullBox = (): Box => ({ x: 0, y: -hdr, w: el.clientWidth, h: window.innerHeight });
    const place = (t: number) => {
      const f = fullBox();
      const lerp = (a: number, b: number) => a + (b - a) * t;
      const b = { x: lerp(base.x, f.x), y: lerp(base.y, f.y), w: lerp(base.w, f.w), h: lerp(base.h, f.h) };
      const r = lerp(base.h / 2, 0);
      const px = (n: number) => `${n}px`;
      Object.assign(film.style, { left: px(b.x), top: px(b.y), width: px(b.w), height: px(b.h), borderRadius: px(r) });
    };
    const follow = () => {
      if (expanded) return;
      base = rel(slot);
      place(0);
    };

    /* ---- 4. scroll: pin, and grow the film pill to the whole viewport ---- */
    const buildScroll = () => {
      scrollTl?.scrollTrigger?.kill();
      scrollTl?.kill();
      const proxy = { t: 0 };
      const content = qa(".e5__fade");
      const lns = qa(".e5__line");
      const cap = q<HTMLElement>(".e5__cap");
      const mob = isMobile();
      scrollTl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: `top ${hdr}px`,
          end: () => `+=${Math.round(window.innerHeight * (mob ? 1.05 : 1.25))}`,
          pin: true,
          scrub: mob ? true : 0.5,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefresh: () => {
            if (proxy.t === 0) {
              expanded = false;
              follow();
            } else base = rel(slot);
          },
          onUpdate: (self) => {
            expanded = self.progress > 0.002;
            if (self.progress > 0.86) el.setAttribute("data-full", "");
            else el.removeAttribute("data-full");
          },
        },
      });
      scrollTl.to(proxy, { t: 1, duration: 0.78, ease: "power3.inOut", onUpdate: () => place(proxy.t) }, 0);
      scrollTl.to(content, { opacity: 0, duration: 0.36, ease: "none" }, 0);
      scrollTl.to(lns[0], { yPercent: -18, duration: 0.7, ease: "power2.in" }, 0);
      scrollTl.to(lns[1], { yPercent: 18, duration: 0.7, ease: "power2.in" }, 0);
      scrollTl.fromTo(cap, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.14, ease: "power2.out" }, 0.8);
      scrollTl.to({}, { duration: 0.08 }, 0.92);
    };

    /* ---- 5. intro ---- */
    const onResize = () => {
      measure();
      if (introDone) ScrollTrigger.refresh();
      else follow();
    };
    let ro: ResizeObserver | null = null;
    let ctx: gsap.Context | null = null;
    let tickFollow: (() => void) | null = null;
    const skipEvents = ["keydown", "pointerdown", "wheel", "touchstart"] as const;
    let skipTimer = 0;
    let skip = () => {};

    const init = () => {
      measure();
      ro = new ResizeObserver(() => onResize());
      ro.observe(sentence);
      if (reduced) {
        el.classList.remove("is-pre");
        follow();
        return;
      }
      ctx = gsap.context(() => {
        const words = qa(".e5__wi");
        const strips = qa(".e5__clip");
        const rest = qa(".e5__rest");
        gsap.set(words, { yPercent: 112, opacity: 1 });
        gsap.set(pills, { "--k": 0 });
        gsap.set(strips, { clipPath: "inset(100% 0% 0% 0%)" });
        gsap.set(rest, { opacity: 0, y: 14 });
        el.classList.remove("is-pre");
        follow();
        tickFollow = follow;
        gsap.ticker.add(follow);
        const tl = gsap.timeline({
          defaults: { ease: "expo.out" },
          onComplete: () => {
            gsap.ticker.remove(follow);
            tickFollow = null;
            introDone = true;
            measure();
            buildScroll();
            ScrollTrigger.refresh();
          },
        });
        tl.to(words.filter((w) => w.closest(".e5__line") === lines[0]), { yPercent: 0, duration: 1.15, stagger: 0.09 }, 0.1);
        tl.to(words.filter((w) => w.closest(".e5__line") === lines[1]), { yPercent: 0, duration: 1.15, stagger: 0.09 }, 0.26);
        tl.to(pills[0], { "--k": 1, duration: 1.15, ease: "expo.inOut" }, 0.5);
        tl.to(pills[1], { "--k": 1, duration: 1.15, ease: "expo.inOut" }, 0.66);
        tl.to(strips, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, stagger: 0.08, ease: "expo.inOut" }, 0.9);
        tl.to(rest, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, ease: "power3.out" }, 1.1);
        skip = () => {
          if (!tl.isActive()) return;
          tl.progress(1);
        };
        skipEvents.forEach((e) => window.addEventListener(e, skip, { passive: true, once: true }));
        skipTimer = window.setTimeout(() => skipEvents.forEach((e) => window.removeEventListener(e, skip)), 2600);
      }, el);
    };

    let started = false;
    let dead = false;
    const begin = () => {
      if (started || dead) return;
      started = true;
      init();
    };
    const fonts = document.fonts?.ready ?? Promise.resolve();
    fonts.then(begin);
    const fallback = window.setTimeout(begin, 1200);

    /* hover on the film pill: the layer sits above it, so pass the state down */
    const hin = () => !expanded && el.setAttribute("data-hb", "");
    const hout = () => el.removeAttribute("data-hb");
    slot.addEventListener("pointerenter", hin);
    slot.addEventListener("pointerleave", hout);

    return () => {
      dead = true;
      window.clearTimeout(fallback);
      window.clearTimeout(skipTimer);
      skipEvents.forEach((e) => window.removeEventListener(e, skip));
      slot.removeEventListener("pointerenter", hin);
      slot.removeEventListener("pointerleave", hout);
      if (tickFollow) gsap.ticker.remove(tickFollow);
      ro?.disconnect();
      scrollTl?.scrollTrigger?.kill();
      scrollTl?.kill();
      ctx?.revert();
      el.removeAttribute("data-full");
    };
  }, []);

  const facts = `${school.board} · ${school.grades} · Mothrowala, Dehradun · since ${school.founded.year}`;
  return (
    <section ref={root} className="e5 is-pre" aria-label={school.fullName}>
      <div className="e5__stage">
        <div className="e5__sentence">
          <h1 className="e5__h1 e5__fade">
            <span className="e5__line">
              <Word>Dedicated</Word>
              <span className="e5__pill e5__pill--a" aria-hidden="true">
                {LEARN.map((p, i) => (
                  <Image key={p.src} src={p.src} alt="" fill sizes="320px" priority={i === 0} style={{ ["--i" as string]: i }} />
                ))}
              </span>
              <Word>to</Word>
            </span>
            <span className="e5__line e5__line--2">
              <Word>excellence,</Word>
              <span className="e5__pill e5__pill--b" aria-hidden="true" />
              <Word>every day.</Word>
            </span>
          </h1>
        </div>

        <div className="e5__meta e5__fade">
          <p className="e5__facts e5__rest">{facts}</p>
          <Ctas tone="light" className="e5__ctas e5__rest" />
          <Creds className="e5__creds e5__rest" />
        </div>

        <ul className="e5__strip e5__fade">
          {STRIP.map((p) => (
            <li key={p.src} className="e5__cell">
              <div className="e5__clip">
                <Image src={p.src} alt={p.alt} fill sizes="(max-width: 860px) 100vw, 25vw" style={{ objectPosition: p.pos }} />
              </div>
            </li>
          ))}
        </ul>

        <div className="e5__film" aria-hidden="true">
          <PhotoReel keys={REEL} />
        </div>
        <p className="e5__cap">
          <span>Mothrowala, Dehradun</span>
          <span className="e5__sep"> · </span>
          <span>since {school.founded.month} {school.founded.year}</span>
        </p>
      </div>
    </section>
  );
}
