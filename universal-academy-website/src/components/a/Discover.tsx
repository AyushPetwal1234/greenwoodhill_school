"use client";

import Image from "next/image";
import { useRef } from "react";
import { leaders, stats, welcome, leadershipTeam } from "@/content/school";
import { img } from "@/content/media";
import Placeholder from "@/components/shared/Placeholder";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { Label, Statement, useRise } from "./ui";
import Ambient from "./Ambient";


const RIDGE_X = [0, 9, 18, 27, 36, 46, 55, 64, 73, 82, 91, 100];
const RIDGE_Y = [16, 9, 12, 4, 8, 1, 6, 3, 10, 6, 12, 8];
const poly = (ys: number[]) => `polygon(${RIDGE_X.map((x, i) => `${x}% ${ys[i]}%`).join(", ")}, 100% 100%, 0% 100%)`;
const CLOSED = poly(RIDGE_X.map(() => 100));
const OPEN = poly(RIDGE_Y);

const FIGS = [
  { v: stats.years.value, s: "", label: "Years", note: stats.years.detail, photo: "film-campus" },
  { v: stats.library.value, s: "+", label: "Library books", note: stats.library.detail, photo: "library" },
  { v: stats.classrooms.value, s: "", label: "Classrooms", note: stats.classrooms.detail, photo: "class-writing" },
  { v: stats.labs.value, s: "", label: "Labs", note: stats.labs.detail, photo: "film-lab-beaker" },
  { v: stats.campus.value, s: " acres", label: "Campus", note: stats.campus.detail, photo: "campus-grounds" },
];
const principal = leaders.find((l) => l.id === welcome.from)!;
/**
 * The Principal's own message, from the school's About page. Its first sentence is the heading
 * ("Education lays the foundation for a meaningful and successful life."), so the note starts after it.
 */
const [FIRST, ...REST] = principal.message;
const NOTE = [FIRST.slice(FIRST.indexOf(". ") + 2), ...REST];

export default function Discover() {
  const ref = useRef<HTMLElement>(null);
  const portrait = img(principal.image);
  useRise(ref);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      // portrait opens through a ridge-shaped mask
      gsap.fromTo(
        ".a-ridgeimg",
        { clipPath: CLOSED },
        { clipPath: OPEN, duration: 1.8, ease: "expo.out", scrollTrigger: { trigger: ".a-ridgeimg", start: "top 80%" } },
      );
      gsap.fromTo(".a-ridgeimg img", { scale: 1.12 }, { scale: 1, duration: 2.2, ease: "expo.out", scrollTrigger: { trigger: ".a-ridgeimg", start: "top 80%" } });
      gsap.to(".a-ridgeimg__inner", { yPercent: -8, ease: "none", scrollTrigger: { trigger: ".a-ridgeimg", scrub: true } });
      // signature draws itself
      const path = ref.current?.querySelector<SVGPathElement>(".a-sig path");
      if (path) {
        const len = path.getTotalLength();
        gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 2.4, ease: "power2.inOut", scrollTrigger: { trigger: path, start: "top 88%" } });
      }
      // figures count up
      gsap.utils.toArray<HTMLElement>(".a-fig__v b").forEach((el) => {
        const end = Number(el.dataset.v);
        const o = { v: 0 };
        el.textContent = "0";
        ScrollTrigger.create({
          trigger: el,
          start: "top 90%",
          once: true,
          onEnter: () =>
            gsap.to(o, { v: end, duration: 2, ease: "expo.out", onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString("en-IN")) }),
        });
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="about" className="a-discover a-has-amb" data-a-theme="light">
      <Ambient hills hillColors={["#DDE7E2", "#D3E0DA"]} />
      <div className="a-wrap">
        <Label n="02">{welcome.heading}</Label>
        <Statement className="a-discover__st" text="Every child arrives curious. We make sure they leave confident." em={[3, 9]} as="h2" />

        <ul className="a-figs">
          {FIGS.map((f) => (
            <li key={f.label} className="a-fig" data-rise>
              <span className="a-fig__img">
                <Image src={img(f.photo).src} alt={img(f.photo).alt} fill sizes="(max-width: 1023px) 46vw, 18vw" />
              </span>
              <p className="a-fig__v">
                <b data-v={f.v}>{f.v.toLocaleString("en-IN")}</b>
                {f.s && <small>{f.s}</small>}
              </p>
              <p className="a-fig__l">{f.label}</p>
              <p className="a-fig__n">{f.note}</p>
            </li>
          ))}
        </ul>

        <div className="a-welcome">
          <figure className="a-welcome__fig">
            <div className="a-ridgeimg" style={{ clipPath: OPEN }}>
              <div className="a-ridgeimg__inner">
                <Image src={portrait.src} alt={portrait.alt} fill sizes="(max-width: 1023px) 92vw, 40vw" />
              </div>
            </div>
            <figcaption className="a-welcome__cap">
              <span>
                {principal.name} · {principal.role}
              </span>
              <Placeholder status={principal.status} label="Portrait to confirm" />
            </figcaption>
          </figure>

          <div className="a-welcome__text">
            <p className="a-mono a-welcome__kicker" data-rise>
              A note from the Principal
            </p>
            <h3 className="a-h2 a-welcome__h" data-rise>
              Education lays the foundation for a <em>meaningful and successful life</em>.
            </h3>
            {NOTE.map((p, i) => (
              <p key={i} className="a-welcome__p" data-rise>
                {p}
              </p>
            ))}
            <div className="a-sig" data-rise>
              <svg viewBox="0 0 300 90" aria-hidden>
                <path d="M8 62c14-30 30-52 40-44 9 8-14 46-6 50 10 5 22-36 34-34 9 2-2 30 6 31 10 1 16-24 25-22 8 2 1 22 9 22 11 0 15-30 26-28 9 2 0 26 9 26 12 0 20-34 32-30 7 3-3 24 6 24 9 0 14-14 22-16M60 74c40-6 120-12 220-20" />
              </svg>
              <p>{welcome.signoff}</p>
            </div>

            {leadershipTeam.length > 0 && (
            <div className="a-team" data-rise>
              <p className="a-mono a-team__h">Leadership team</p>
              <ul className="a-team__list">
                {leadershipTeam.map((p) => (
                  <li key={p.id} className="a-team__card">
                    <span className="a-team__mono" aria-hidden>
                      <svg viewBox="0 0 64 64">
                        <path d="M0 46 L12 34 L22 40 L34 26 L46 36 L56 30 L64 36 V64 H0Z" />
                      </svg>
                      <b>{p.initials}</b>
                    </span>
                    <span className="a-team__t">
                      <span className="a-team__name">{p.name}</span>
                      <span className="a-team__role">{p.role}</span>
                    </span>
                    <Placeholder status={p.status} label="Portrait to confirm" />
                  </li>
                ))}
              </ul>
            </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
