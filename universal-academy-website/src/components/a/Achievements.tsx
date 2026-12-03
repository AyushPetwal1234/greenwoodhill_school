"use client";

import Image from "next/image";
import clsx from "clsx";
import { useMemo, useRef, useState } from "react";
import { achievements as ALL, school } from "@/content/school";
import { img } from "@/content/media";
import Placeholder from "@/components/shared/Placeholder";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { Label } from "./ui";
import "@/app/a/a-v2.css";

/**
 * Oldest to newest, so the trail climbs through the years. Sorted by the first year shown
 * ("2023–26" sits with 2023), then by the end year.
 */
const yearsOf = (y: string) => {
  const [a, b] = y.split(/[–-]/);
  const start = Number(a);
  const end = b ? Number(a.slice(0, 4 - b.length) + b) : start;
  return [end, start];
};
const achievements = [...ALL].sort((p, q) => {
  const [pe, ps] = yearsOf(p.year);
  const [qe, qs] = yearsOf(q.year);
  return ps - qs || pe - qe;
});
const N = achievements.length;
const W = 1000;
const H = 150;

/** Summit i sits above card i; valleys between. Heights vary so the ridge reads as hills, not a zig-zag. */
const SUMMITS = achievements.map((_, i) => ({ x: 70 + (i * (W - 140)) / (N - 1), y: [60, 50, 54, 38, 30, 14][i % 6] }));
const RIDGE_D = (() => {
  const pts: [number, number][] = [[0, 128]];
  SUMMITS.forEach((s, i) => {
    if (i > 0) {
      const prev = SUMMITS[i - 1];
      pts.push([(prev.x + s.x) / 2 - 18, 108 + (i % 2) * 10], [(prev.x + s.x) / 2 + 12, 96 - (i % 3) * 6]);
    }
    pts.push([s.x - 22, s.y + 18], [s.x, s.y], [s.x + 26, s.y + 22]);
  });
  pts.push([W, 120]);
  // Catmull-Rom → cubic Bézier so the ridge reads as hills, not a zig-zag
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const t = 0.18;
    d += ` C${(p1[0] + (p2[0] - p0[0]) * t).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) * t).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) * t).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) * t).toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
})();

/** Topographic contour rings drawn procedurally behind the trail. */
function contours(cx: number, cy: number, n: number, seed: number) {
  return Array.from({ length: n }, (_, k) => {
    const r = 60 + k * 46;
    const steps = 64;
    let d = "";
    for (let s = 0; s <= steps; s++) {
      const a = (s / steps) * Math.PI * 2;
      const wob = 1 + 0.08 * Math.sin(a * 3 + seed + k * 0.6) + 0.05 * Math.cos(a * 5 - k * 0.9 + seed);
      const x = cx + Math.cos(a) * r * 1.35 * wob;
      const y = cy + Math.sin(a) * r * wob;
      d += (s ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }
    return d + "Z";
  });
}

export default function Achievements() {
  const ref = useRef<HTMLElement>(null);
  const ridge = useRef<SVGPathElement>(null);
  const climber = useRef<HTMLSpanElement>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const rings = useMemo(() => [...contours(1180, 380, 9, 1.3), ...contours(260, 640, 7, 4.1)], []);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const vp = root.querySelector<HTMLElement>(".a-sum__vp")!;
        const track = root.querySelector<HTMLElement>(".a-sum__track")!;
        const cards = gsap.utils.toArray<HTMLElement>(".a-sum__card", root);
        const path = ridge.current!;
        const len = path.getTotalLength();
        root.classList.add("is-pinned");
        const dist = () => Math.max(0, track.scrollWidth - vp.clientWidth);

        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        const tween = gsap.to(track, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: () => "+=" + dist() * 1.05,
            pin: true,
            scrub: 0.9,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress;
              path.style.strokeDashoffset = String(len * (1 - p));
              const pt = path.getPointAtLength(len * p);
              if (climber.current) {
                climber.current.style.left = `${(pt.x / W) * 100}%`;
                climber.current.style.top = `${(pt.y / H) * 100}%`;
              }
              // the card nearest the viewport centre is the active summit
              const mid = window.innerWidth / 2;
              let best = 0;
              let bestD = Infinity;
              cards.forEach((c, i) => {
                const r = c.getBoundingClientRect();
                const d = Math.abs(r.left + r.width / 2 - mid);
                if (d < bestD) {
                  bestD = d;
                  best = i;
                }
              });
              if (best !== activeRef.current) {
                activeRef.current = best;
                setActive(best);
              }
            },
          },
        });

        cards.forEach((card) => {
          const st = { trigger: card, containerAnimation: tween, scrub: true };
          gsap.fromTo(card.querySelector(".a-sum__img"), { clipPath: "inset(100% 0% 0% 0% round 6px)" }, { clipPath: "inset(0% 0% 0% 0% round 6px)", ease: "none", scrollTrigger: { ...st, start: "left 98%", end: "left 58%" } });
          gsap.fromTo(card.querySelector(".a-sum__img img"), { scale: 1.12 }, { scale: 1, ease: "none", scrollTrigger: { ...st, start: "left 98%", end: "left 30%" } });
          gsap.fromTo(card.querySelector(".a-sum__yr"), { xPercent: 40 }, { xPercent: -40, ease: "none", scrollTrigger: { ...st, start: "left right", end: "right left" } });
          gsap.fromTo(card.querySelectorAll(".a-sum__txt > *"), { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.08, ease: "power2.out", scrollTrigger: { ...st, start: "left 80%", end: "left 50%" } });
        });
        gsap.to(".a-sum__topo", { xPercent: -12, ease: "none", scrollTrigger: { trigger: root, start: "top top", end: () => "+=" + dist(), scrub: true } });

        return () => root.classList.remove("is-pinned");
      });
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".a-sum__head > *", { y: 40, autoAlpha: 0, stagger: 0.08, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: root, start: "top 75%" } });
      });
      if (prefersReducedMotion()) gsap.set(ridge.current, { clearProps: "all" });
    },
    { scope: ref },
  );

  const cur = achievements[active];

  return (
    <section ref={ref} className="a-sum" data-a-theme="light" aria-labelledby="a-sum-h">
      <svg className="a-sum__topo" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {rings.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </svg>

      <div className="a-sum__frame">
        <header className="a-wrap a-sum__head">
          <div>
            <Label n="06">Achievements &amp; excellence</Label>
            <h2 id="a-sum-h" className="a-h2">
              Proud moments, <em>earned together.</em>
            </h2>
          </div>
          <div className="a-sum__now" aria-live="polite">
            <span className="a-mono a-sum__now-n">
              {String(active + 1).padStart(2, "0")} <i>/ {String(N).padStart(2, "0")}</i>
            </span>
            <span className="a-sum__now-t">
              <b>{cur.category}</b> · {cur.year}
            </span>
          </div>
        </header>

        <div className="a-wrap" aria-hidden>
          <div className="a-sum__trail">
            {/* the ridge stretches to the screen; peaks and the climber are HTML so they never distort */}
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="a-sum__ridge">
              <path d={RIDGE_D} className="a-sum__ridge-ghost" />
              <path ref={ridge} d={RIDGE_D} className="a-sum__ridge-line" />
            </svg>
            {SUMMITS.map((s, i) => (
              <span
                key={i}
                className={clsx("a-sum__peak", i === active && "is-on", i < active && "is-done")}
                style={{ left: `${(s.x / W) * 100}%`, top: `${(s.y / H) * 100}%` }}
              >
                <i className="a-sum__flag" />
                <b>{achievements[i].year}</b>
              </span>
            ))}
            <span ref={climber} className="a-sum__climber" style={{ left: 0, top: `${(128 / H) * 100}%` }} />
          </div>
        </div>

        <div className="a-sum__vp">
          <ol className="a-sum__track">
            <li className="a-sum__intro">
              <p className="a-sum__intro-t">
                Summits since {school.founded.year}, climbed by students, teachers and the whole school together.
              </p>
              <p className="a-mono a-sum__intro-h">
                <span aria-hidden>→</span> Keep scrolling along the ridge
              </p>
            </li>
            {achievements.map((a, i) => {
              const m = a.image ? img(a.image) : null;
              return (
                <li key={a.title} className={clsx("a-sum__card", i % 2 && "is-low", i === active && "is-on")}>
                  <span className="a-sum__yr" aria-hidden>
                    {a.year.slice(0, 4)}
                  </span>
                  <div className={clsx("a-sum__img", !m && "is-type")}>
                    {m ? (
                      <Image src={m.src} alt={m.alt} fill sizes="(max-width: 1023px) 80vw, 30vw" />
                    ) : (
                      <div className="a-sum__laurel">
                        <svg viewBox="0 0 120 120" aria-hidden>
                          <path d="M60 104C30 96 16 72 18 40M60 104c30-8 44-32 42-64" fill="none" stroke="currentColor" strokeWidth="1.2" />
                          {Array.from({ length: 7 }, (_, k) => (
                            <g key={k}>
                              <ellipse cx={22 + k * 2} cy={44 + k * 9} rx="7" ry="3" transform={`rotate(-40 ${22 + k * 2} ${44 + k * 9})`} fill="currentColor" opacity=".7" />
                              <ellipse cx={98 - k * 2} cy={44 + k * 9} rx="7" ry="3" transform={`rotate(40 ${98 - k * 2} ${44 + k * 9})`} fill="currentColor" opacity=".7" />
                            </g>
                          ))}
                        </svg>
                        <b>{a.year}</b>
                        <span className="a-mono">Photo to come</span>
                      </div>
                    )}
                    <span className="a-sum__badge">
                      <Placeholder status={a.status} />
                    </span>
                    <span className="a-sum__idx a-mono">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <div className="a-sum__txt">
                    <p className="a-mono a-sum__cat">
                      <span>{a.category}</span>
                      <span>{a.year}</span>
                    </p>
                    <h3 className="a-sum__t">{a.title}</h3>
                    <p className="a-sum__p">{a.body}</p>
                  </div>
                </li>
              );
            })}
            <li className="a-sum__outro">
              <p className="a-sum__outro-t">
                The next summit is <em>this week.</em>
              </p>
              <a href="#this-week" className="a-btn a-btn--ghost">
                <span className="a-btn__t">See this week at school</span>
                <span className="a-btn__i" aria-hidden>
                  →
                </span>
              </a>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
