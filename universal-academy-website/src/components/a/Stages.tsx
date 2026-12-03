"use client";

import Image from "next/image";
import clsx from "clsx";
import { useRef, useState } from "react";
import { stages } from "@/content/school";
import { img } from "@/content/media";
import { gsap, useGSAP } from "@/lib/gsap";
import { GridLines, Label, Statement, useRise } from "./ui";
import Ambient from "./Ambient";


/** Westbourne pinned stage list: photo wipes on the left while stages open one at a time on the right. */
export default function Stages() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  useRise(ref);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const items = gsap.utils.toArray<HTMLElement>(".a-stage");
        const bodies = items.map((it) => it.querySelector(".a-stage__body"));
        const shots = gsap.utils.toArray<HTMLElement>(".a-stages__shot");
        gsap.set(bodies.slice(1), { height: 0, autoAlpha: 0 });
        gsap.set(shots.slice(1), { clipPath: "inset(100% 0% 0% 0%)" });
        gsap.set(shots.map((s) => s.querySelector("img")), { scale: 1.18 });
        gsap.set(shots[0].querySelector("img"), { scale: 1 });
        let last = 0;
        const tl = gsap.timeline({
          defaults: { ease: "power3.inOut" },
          scrollTrigger: {
            trigger: ".a-stages__pin",
            start: "top top",
            end: () => `+=${window.innerHeight * 2.6}`,
            pin: true,
            scrub: 0.7,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const i = Math.min(items.length - 1, Math.floor(self.progress * items.length * 0.999));
              if (i !== last) {
                last = i;
                setActive(i);
              }
            },
          },
        });
        for (let i = 1; i < items.length; i++) {
          const at = i - 0.5;
          tl.to(bodies[i - 1], { height: 0, autoAlpha: 0, duration: 0.5 }, at)
            .to(bodies[i], { height: "auto", autoAlpha: 1, duration: 0.5 }, at)
            .to(shots[i], { clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, ease: "expo.inOut" }, at - 0.05)
            .to(shots[i].querySelector("img"), { scale: 1, duration: 0.9, ease: "power2.out" }, at - 0.05)
            .to(shots[i - 1].querySelector("img"), { scale: 1.08, yPercent: -4, duration: 0.6 }, at - 0.05);
        }
        tl.to({}, { duration: 0.5 });
        return () => setActive(0);
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="academics" className="a-stages a-has-amb" data-a-theme="light">
      <Ambient />
      <div className="a-wrap a-stages__intro">
        <Label n="03">Academics · Playgroup to Class XII</Label>
        <Statement text="Four stages. One path from first steps to the board exams." em={[3, 4]} as="h2" className="a-stages__st" />
      </div>
      <div className="a-stages__pin">
        <div className="a-wrap a-stages__grid">
          <div className="a-stages__media" aria-hidden>
            {stages.map((s) => {
              const m = img(s.image);
              return (
                <div key={s.id} className="a-stages__shot">
                  <Image src={m.src} alt="" fill loading="eager" sizes="(max-width: 1023px) 1px, 46vw" />
                </div>
              );
            })}
            <GridLines cols={4} />
            <p className="a-stages__count a-mono">
              <span>{String(active + 1).padStart(2, "0")}</span> / {String(stages.length).padStart(2, "0")}
            </p>
          </div>
          <ol className="a-stages__list">
            {stages.map((s, i) => {
              const m = img(s.image);
              return (
                <li key={s.id} className={clsx("a-stage", i === active && "is-active")}>
                  <div className="a-stage__head">
                    <span className="a-stage__n a-mono">0{i + 1}</span>
                    <h3 className="a-stage__name">{s.name}</h3>
                    <span className="a-stage__grades a-mono">{s.grades}</span>
                  </div>
                  <div className="a-stage__body">
                    <div className="a-stage__mimg">
                      <Image src={m.src} alt={m.alt} fill sizes="(max-width: 1023px) 92vw, 1px" />
                    </div>
                    <p className="a-stage__title">{s.title}</p>
                    <p className="a-stage__text">{s.body.split(/(?<=\.)\s/)[0]}</p>
                    <a href="#academics" className="a-btn a-btn--line">
                      <span className="a-btn__t">Explore {s.name.toLowerCase()}</span>
                      <span className="a-btn__i" aria-hidden>
                        →
                      </span>
                    </a>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
