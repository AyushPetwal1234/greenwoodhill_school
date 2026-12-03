"use client";

import { useRef } from "react";
import clsx from "clsx";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { leaders, leadershipTeam } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { Label, Photo, hasPhoto, initialsOf, openDesk } from "./ui";
import Dust from "./Dust";

/** Cloud positions (desktop), in % of the stage, filled in the order of `leaders`. depth drives parallax speed. */
const LEADER_SLOTS: { x: number; y: number; w: number; depth: number; pos?: string }[] = [
  { x: 6, y: 8, w: 18, depth: 0.9, pos: "50% 20%" },
  { x: 76, y: 6, w: 17.5, depth: 0.6, pos: "50% 20%" },
  { x: 14, y: 56, w: 15.5, depth: 1.1, pos: "50% 30%" },
  { x: 71, y: 58, w: 15, depth: 0.75, pos: "50% 25%" },
];

const EXTRAS = [
  { k: "students-assembly", x: 29, y: 3, w: 11.5, ratio: "4/3", depth: 1.6 },
  { k: "speech", x: 58, y: 77, w: 12, ratio: "4/3", depth: 1.8 },
  { k: "guests", x: 1, y: 51, w: 9.5, ratio: "1/1", depth: 2.1 },
  { k: "award-stage", x: 89, y: 47, w: 10, ratio: "3/4", depth: 1.4 },
  { k: "class-seniors", x: 31, y: 79, w: 10, ratio: "4/3", depth: 2.3 },
  { k: "library", x: 58, y: 4, w: 9.5, ratio: "1/1", depth: 1.9 },
];

/** DSTU "Rectorate" cloud: portraits of different sizes drifting around the centred heading. */
export default function Leadership() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const items = gsap.utils.toArray<HTMLElement>(".c-cloud__item", root.current);
        items.forEach((el) => {
          const d = Number(el.dataset.depth ?? 1);
          gsap.fromTo(el, { y: 160 * d }, { y: -160 * d, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 1.2 } });
          gsap.from(el.querySelector(".c-cloud__card"), {
            autoAlpha: 0,
            scale: 0.8,
            duration: 1.6,
            ease: "expo.out",
            delay: Math.random() * 0.5,
            scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
          });
        });
        // mouse drift
        const movers = items.map((el) => ({
          x: gsap.quickTo(el.querySelector(".c-cloud__card"), "x", { duration: 1.4, ease: "power3.out" }),
          y: gsap.quickTo(el.querySelector(".c-cloud__card"), "y", { duration: 1.4, ease: "power3.out" }),
          d: Number(el.dataset.depth ?? 1),
        }));
        const onMove = (e: PointerEvent) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          movers.forEach((m) => {
            m.x(-nx * 36 * m.d);
            m.y(-ny * 24 * m.d);
          });
        };
        const el = root.current!;
        el.addEventListener("pointermove", onMove);
        return () => el.removeEventListener("pointermove", onMove);
      });
      gsap.from(gsap.utils.toArray(".c-cloud__center > *", root.current), {
        y: 40,
        autoAlpha: 0,
        duration: 1.4,
        stagger: 0.1,
        ease: "expo.out",
        scrollTrigger: { trigger: root.current, start: "top 65%", once: true },
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="c-cloud">
      <div className="c-cloud__glow" aria-hidden />
      <Dust density={0.7} />
      {EXTRAS.map((e) => (
        <div key={e.k} className="c-cloud__item c-cloud__item--extra" data-depth={e.depth} style={{ left: `${e.x}%`, top: `${e.y}%`, width: `${e.w}vw` }} aria-hidden>
          <div className="c-cloud__card" style={{ aspectRatio: e.ratio }}>
            <Photo k={e.k} eager sizes="14vw" alt="" />
          </div>
        </div>
      ))}

      <div className="c-cloud__center">
        <Label hi="नेतृत्व" en="Leadership" />
        <h2 className="c-h2 c-h2--xl">
          The people who <em>keep the standard</em>
        </h2>
        <p className="c-cloud__lede">
          Choose a portrait to read a message from their desk.
        </p>
      </div>

      <ul className="c-cloud__leaders">
        {leaders.map((l, i) => {
          const p = LEADER_SLOTS[i % LEADER_SLOTS.length];
          const photo = hasPhoto(l.image);
          return (
            <li
              key={l.id}
              className={clsx("c-cloud__item c-cloud__item--leader")}
              data-depth={p.depth}
              style={{ left: `${p.x}%`, top: `${p.y}%`, ["--w" as string]: `${p.w}vw` }}
            >
              <button type="button" className={clsx("c-cloud__card c-leader", !photo && "c-mono")} data-cursor="Read" onClick={() => openDesk(l.id)} aria-label={`${l.name}, ${l.role}. Read the message from the ${l.role}'s desk`}>
                {photo ? (
                  <Photo k={l.image} eager sizes="(min-width:1024px) 20vw, 60vw" style={{ objectPosition: p.pos }} />
                ) : (
                  <span className="c-mono__ring" aria-hidden>
                    <span className="c-mono__initials">{initialsOf(l.name)}</span>
                  </span>
                )}
                <span className="c-leader__veil" aria-hidden />
                <span className={clsx("c-leader__cap", !photo && "c-mono__cap")}>
                  <span className="c-leader__role">{l.role}</span>
                  <span className="c-leader__name">{l.name}</span>
                  <span className="c-leader__more">Read message →</span>
                </span>
                <Placeholder status={photo || l.status !== "real" ? l.status : "placeholder"} label={photo ? undefined : "Portrait to come"} className="c-leader__badge" />
              </button>
            </li>
          );
        })}
        {leadershipTeam.map((m) => (
          <li key={m.id} className="c-cloud__item c-cloud__item--leader c-cloud__item--mono" data-depth={1.3} style={{ left: "44.5%", top: "71%", ["--w" as string]: "10.5vw" }}>
            <div className="c-cloud__card c-mono" role="group" aria-label={`${m.name}, ${m.role}`}>
              <span className="c-mono__ring" aria-hidden>
                <span className="c-mono__initials">{m.initials}</span>
              </span>
              <span className="c-leader__cap c-mono__cap">
                <span className="c-leader__role">{m.role}</span>
                <span className="c-leader__name">{m.name}</span>
              </span>
              <Placeholder status={m.status} label="Portrait to confirm" className="c-leader__badge" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
