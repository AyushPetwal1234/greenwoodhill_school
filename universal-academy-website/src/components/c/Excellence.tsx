"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { values } from "@/content/school";
import { CrestMark, Label, Photo, hasPhoto, toRoman } from "./ui";
import Dust from "./Dust";

/** A school photo for each value (shown as gold-ringed medallions around the crest). */
const VALUE_IMG: Record<string, string> = {
  Integrity: "students-line",
  Excellence: "award-class-2",
  Discipline: "march-past-2",
  Compassion: "kg-room-3",
  Responsibility: "film-lab-hands",
  Innovation: "film-lab-beaker",
  Leadership: "speech",
};
/** Photos for any value not listed above, in order. */
const VALUE_FALLBACK = ["students-line", "award-class-2", "march-past-2", "kg-room-3", "film-lab-hands", "film-lab-beaker", "speech"];
const valueImg = (name: string, i: number) => {
  const k = VALUE_IMG[name];
  return hasPhoto(k) ? k : VALUE_FALLBACK[i % VALUE_FALLBACK.length];
};
const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
import type { CrestProgress } from "./Crest3D";

const Crest3D = dynamic(() => import("./Crest3D"), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Zlín-inspired 3D moment: a gold-leaf crest (the G and H of the school crest) turning with scroll while the values
 * of the Code of Excellence light up one by one in an arc around it.
 */
export default function Excellence() {
  const root = useRef<HTMLElement>(null);
  const progress = useRef<CrestProgress>({ p: 0, mx: 0, my: 0 });
  const [lit, setLit] = useState(-1);
  const litRef = useRef(-1);
  const [mount3D, setMount3D] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);

  // load the 3D scene after first paint, when the section approaches
  useEffect(() => {
    const el = root.current!;
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting);
        if (e.isIntersecting && hasWebGL()) setMount3D(true);
      },
      { rootMargin: "400px 0px" },
    );
    const t = window.setTimeout(() => io.observe(el), 600);
    const onMove = (e: PointerEvent) => {
      progress.current.mx = e.clientX / window.innerWidth - 0.5;
      progress.current.my = e.clientY / window.innerHeight - 0.5;
    };
    el.addEventListener("pointermove", onMove);
    return () => {
      clearTimeout(t);
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
    };
  }, []);

  useGSAP(
    () => {
      const set = (p: number) => {
        progress.current.p = p;
        const i = Math.min(values.length - 1, Math.floor(p * (values.length + 0.4) - 0.2));
        if (i !== litRef.current) {
          litRef.current = i;
          setLit(i);
        }
      };
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: () => `+=${window.innerHeight * 2.4}`,
          pin: true,
          anticipatePin: 1,
          scrub: true,
          onUpdate: (s) => set(s.progress),
        });
        return () => st.kill();
      });
      mm.add("(max-width: 1023px)", () => {
        const st = ScrollTrigger.create({
          trigger: root.current!.querySelector(".c-code__list"),
          start: "top 70%",
          end: "bottom 50%",
          onUpdate: (s) => set(s.progress),
        });
        return () => st.kill();
      });
      if (!prefersReducedMotion()) {
        gsap.from(gsap.utils.toArray(".c-code__head > *", root.current), {
          y: 30,
          autoAlpha: 0,
          duration: 1.3,
          stagger: 0.1,
          ease: "expo.out",
          scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
        });
      }
    },
    { scope: root },
  );

  const n = values.length;

  return (
    <section ref={root} className="c-code c-tone--night" aria-label="The Code of Excellence">
      <div className="c-code__aura" aria-hidden />
      <Dust density={1.1} />
      <div className="c-code__head">
        <Label hi="मूल्य" en="Values" />
        <h2 className="c-h2">
          The Code of <em>Excellence</em>
        </h2>
        <p className="c-code__lede">{COUNT[values.length] ?? values.length} values, set in gold.</p>
      </div>

      <div className="c-code__stage">
        <div className={clsx("c-crest3d", ready && "is-ready")}>
          <CrestMark className="c-crest3d__fallback" />
          {mount3D && <Crest3D progress={progress} active={visible} onReady={() => setReady(true)} />}
        </div>

        <ol className="c-code__list">
          {values.map((v, i) => {
            // arc from 200° to 340° across the top, then the last values sweep down the sides
            const a = ((180 + (180 * (i + 0.5)) / n) * Math.PI) / 180;
            return (
              <li
                key={v.name}
                className={clsx("c-value", i <= lit && "is-lit", i === lit && "is-current")}
                style={{ ["--x" as string]: Math.cos(a).toFixed(3), ["--y" as string]: Math.sin(a).toFixed(3) }}
              >
                <span className="c-value__medal" aria-hidden>
                  <Photo k={valueImg(v.name, i)} eager sizes="120px" alt="" />
                  <span className="c-value__veil" />
                </span>
                <span className="c-value__n">{toRoman(i + 1)}</span>
                <span className="c-value__name">{v.name}</span>
                <span className="c-value__line">{v.line}</span>
              </li>
            );
          })}
        </ol>

        <p className="c-code__current" aria-live="polite">
          {lit >= 0 ? (
            <>
              <span>{values[lit].name}</span>
              {values[lit].line}
            </>
          ) : (
            <span className="c-code__hint">Scroll to set the stars</span>
          )}
        </p>
      </div>
    </section>
  );
}
