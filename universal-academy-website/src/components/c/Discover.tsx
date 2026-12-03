"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { leaders, school, welcome } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { Icon, Label, Photo, hasPhoto, initialsOf, openDesk } from "./ui";

/** From the Principal's Desk: a signed letter on ivory, portrait in a gold arch that draws in. */
export default function Discover() {
  const root = useRef<HTMLDivElement>(null);
  const principal = leaders.find((l) => l.id === welcome.from) ?? leaders[0];
  // the next two desks after the Principal's, whatever the school calls them
  const desks = leaders.filter((l) => l.id !== principal.id).slice(0, 2);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 75%", once: true }, defaults: { ease: "expo.out" } });
      tl.fromTo(q(".c-arch .c-draw"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2.2, stagger: 0.25, ease: "power2.inOut" }, 0)
        .from(q(".c-arch__photo"), { clipPath: "inset(100% 0 0 0)", duration: 1.6, ease: "expo.inOut" }, 0.3)
        .from(q(".c-arch__photo img"), { scale: 1.12, duration: 2.2 }, 0.3)
        .from(q(".c-letter__head > *"), { y: 30, autoAlpha: 0, duration: 1.2, stagger: 0.1 }, 0.2)
        .from(q(".c-letter__body p"), { y: 24, autoAlpha: 0, duration: 1.2, stagger: 0.12 }, 0.5)
        .from(q(".c-dropcap"), { scale: 0.6, autoAlpha: 0, duration: 1.4, transformOrigin: "0% 100%" }, 0.6)
        .fromTo(q(".c-sign .c-draw"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8, ease: "power2.inOut" }, 1.1)
        .from(q(".c-sign__name"), { autoAlpha: 0, y: 10, duration: 1 }, 1.2)
        .from(q(".c-letter__links > *"), { autoAlpha: 0, y: 12, duration: 0.9, stagger: 0.08 }, 1.4);
    },
    { scope: root },
  );

  // the homepage keeps the letter short; the full message opens in the desk panel
  const first = welcome.note[0];
  const rest = [welcome.note[welcome.note.length - 1]];

  return (
    <div ref={root} className="c-discover">
      <div className="c-discover__grid">
        <figure className="c-arch">
          <div className="c-arch__photo">
            {hasPhoto(principal.image) ? (
              <Photo k={principal.image} eager sizes="(min-width:1024px) 30vw, 80vw" style={{ objectPosition: "50% 30%" }} />
            ) : (
              <span className="c-mono" style={{ position: "absolute", inset: 0 }} aria-hidden>
                <span className="c-mono__ring">
                  <span className="c-mono__initials">{initialsOf(principal.name)}</span>
                </span>
              </span>
            )}
          </div>
          <svg className="c-arch__line" viewBox="0 0 400 520" aria-hidden>
            <path className="c-draw" pathLength={1} d="M14 516 V200 A186 186 0 0 1 386 200 V516" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <path className="c-draw" pathLength={1} d="M2 520 V200 A198 198 0 0 1 398 200 V520" fill="none" stroke="currentColor" strokeWidth=".6" />
          </svg>
          <figcaption className="c-arch__cap">
            <span>{principal.name}</span>
            <span className="c-arch__role">{principal.role}</span>
            <Placeholder status={principal.status} label="Portrait to confirm" />
          </figcaption>
        </figure>

        <article className="c-letter">
          <header className="c-letter__head">
            <Label hi="परिचय" en={`Discover ${school.name}`} tone="ink" />
            <h2 className="c-h2">
              From the Principal&apos;s <em>Desk</em>
            </h2>
          </header>
          <div className="c-letter__body">
            <p>
              <span className="c-dropcap" aria-hidden>
                {first.charAt(0)}
              </span>
              <span className="sr-only">{first.charAt(0)}</span>
              {first.slice(1)}
            </p>
            {rest.map((p) => (
              <p key={p.slice(0, 20)}>{p}</p>
            ))}
          </div>
          <div className="c-sign">
            <span className="c-sign__name">With warm regards,</span>
            <svg viewBox="0 0 320 60" className="c-sign__flourish" aria-hidden>
              <path
                className="c-draw"
                pathLength={1}
                d="M6 40 C40 10 70 8 74 26 C78 44 52 50 60 30 C70 6 110 4 118 30 C122 44 140 46 160 32 C190 12 230 14 250 34 C262 46 290 40 314 22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <p className="c-sign__who">{welcome.signoff}</p>
          </div>
          <div className="c-letter__links">
            <button type="button" className="c-btn c-btn--ink" onClick={() => openDesk(principal.id)}>
              Read the full message <Icon name="arrow" size={18} />
            </button>
            {/* the two desk links travel as a pair, so a narrow column wraps 1 + 2, never 2 + 1 */}
            <span className="c-letter__desks">
              {desks.map((d) => (
                <button key={d.id} type="button" className="c-textbtn" onClick={() => openDesk(d.id)}>
                  {d.role}&apos;s desk <Icon name="arrow" size={16} />
                </button>
              ))}
            </span>
          </div>
        </article>
      </div>
    </div>
  );
}
