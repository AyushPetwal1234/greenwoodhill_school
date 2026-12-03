"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { school, stages } from "@/content/school";
import { useLenis } from "@/components/shared/SmoothScroll";
import { Label, Photo } from "./ui";
import Dust from "./Dust";

/** Portrait-friendly crops for the half-screen photo column. */
const MEDIA_OVERRIDE: Record<string, string> = { kindergarten: "kg-experiment" };

/** Photos drifting behind the statement at different speeds. */
const DRIFT = [
  { k: "film-guitar", x: 4, y: 12, w: 15, s: 1.4 },
  { k: "film-cricket", x: 78, y: 6, w: 17, s: 0.8 },
  { k: "kg-paint", x: 86, y: 58, w: 10, s: 1.8 },
  { k: "film-lab-hands", x: 8, y: 66, w: 14, s: 1.1 },
  { k: "band", x: 60, y: 82, w: 12, s: 2.1 },
];

/** Drawn from the school's vision: "We believe every child has a unique spark." */
const STATEMENT = ["Since", `${school.founded.year},`, "the", "standard", "is", "the", "same:", "every", "child", "has", "a", "unique", "spark,", "and", "we", "help", "it", "grow."];
const EM_FROM = 7;

/** Westbourne: a large serif statement that un-blurs word by word. */
export function Statement() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        gsap.utils.toArray(".c-statement__w", root.current),
        { opacity: 0.12, filter: "blur(10px)", yPercent: 18 },
        {
          opacity: 1,
          filter: "blur(0px)",
          yPercent: 0,
          stagger: 0.12,
          ease: "power2.out",
          scrollTrigger: { trigger: root.current, start: "top 75%", end: "bottom 60%", scrub: 0.8 },
        },
      );
      gsap.from(".c-statement__rule", { scaleX: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top 80%", end: "top 30%", scrub: true } });
      gsap.utils.toArray<HTMLElement>(".c-drift", root.current).forEach((el) => {
        const sp = Number(el.dataset.speed ?? 1);
        gsap.fromTo(el, { y: 120 * sp }, { y: -120 * sp, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
      });
    },
    { scope: root },
  );
  return (
    <section ref={root} className="c-statement c-tone--night" aria-label="Our standard">
      {DRIFT.map((d) => (
        <div key={d.k} className="c-drift" data-speed={d.s} style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${d.w}vw` }} aria-hidden>
          <Photo k={d.k} sizes="18vw" alt="" />
        </div>
      ))}
      <Dust density={0.6} />
      <span className="c-statement__rule" aria-hidden />
      <p className="c-statement__text">
        {STATEMENT.map((w, i) => (
          <span key={i} className={clsx("c-statement__w", i >= EM_FROM && "is-em")}>
            {w}{" "}
          </span>
        ))}
      </p>
      <p className="c-statement__sign">
        {school.name} · Est. {school.founded.year}
      </p>
    </section>
  );
}

/** Westbourne pinned stage list: stages open one at a time while the photo wipes to match. */
export function Stages() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const lenis = useLenis();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: () => `+=${window.innerHeight * (stages.length - 0.4)}`,
          pin: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            const i = Math.min(stages.length - 1, Math.floor(self.progress * stages.length * 0.999));
            if (i !== activeRef.current) {
              activeRef.current = i;
              setActive(i);
            }
            gsap.set(root.current!.querySelector(".c-stages__bar i"), { scaleY: self.progress });
          },
        });
        return () => st.kill();
      });
      if (!prefersReducedMotion()) {
        gsap.from(gsap.utils.toArray(".c-stages__head > *", root.current), {
          y: 30,
          autoAlpha: 0,
          stagger: 0.1,
          duration: 1.2,
          ease: "expo.out",
          scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
        });
      }
    },
    { scope: root },
  );

  const select = (i: number) => {
    const st = ScrollTrigger.getAll().find((s) => s.trigger === root.current && s.pin);
    if (st) {
      const y = st.start + ((st.end - st.start) * (i + 0.5)) / stages.length;
      if (lenis) lenis.scrollTo(y, { duration: 1.4 });
      else window.scrollTo({ top: y, behavior: "smooth" });
    } else {
      activeRef.current = i;
      setActive(i);
    }
  };

  return (
    <section ref={root} id="academics" className="c-stages c-tone--ivory" aria-label="Academics, stage by stage">
      <div className="c-stages__media" aria-hidden>
        {stages.map((s, i) => (
          <div key={s.id} className={clsx("c-stages__img", i <= active && "is-in", i === active && "is-current")} style={{ zIndex: i }}>
            <Photo k={MEDIA_OVERRIDE[s.id] ?? s.image} eager sizes="(min-width:1024px) 50vw, 100vw" />
          </div>
        ))}
        <div className="c-grid-lines c-grid-lines--soft" />
        <span className="c-stages__num">{String(active + 1).padStart(2, "0")}</span>
      </div>
      <div className="c-stages__panel">
        <div className="c-stages__head">
          <Label hi="शिक्षा" en="Academics · Playgroup to XII" tone="ink" />
          <h2 className="c-h2">
            Four stages, <em>one standard</em>
          </h2>
        </div>
        <div className="c-stages__bar" aria-hidden>
          <i />
        </div>
        <ol className="c-stages__list">
          {stages.map((s, i) => (
            <li key={s.id} className={clsx("c-stage", i === active && "is-open")}>
              <button type="button" className="c-stage__btn" aria-expanded={i === active} onClick={() => select(i)}>
                <span className="c-stage__n">0{i + 1}</span>
                <span className="c-stage__name">{s.name}</span>
                <span className="c-stage__grades">{s.grades}</span>
              </button>
              <div className="c-stage__body">
                <div>
                  <div className="c-stage__photo">
                    <Photo k={s.image} sizes="(min-width:1024px) 1px, 92vw" />
                  </div>
                  <h3 className="c-stage__title">{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
