"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import { hash, r1, rng, yy } from "@/lib/alumni/util";

/**
 * Hero constellation: every alumnus is a star, every batch a constellation. Hovering or focusing a batch
 * lights it and draws its lines; when idle the sky slowly cycles through the batches by itself.
 * All coordinates come from a seeded PRNG and are rounded, so server and client markup match.
 */
export type BatchStars = { batch: number; count: number; cities: string[]; names: string[] };

const W = 1000;
const H = 560;

function layout(batches: BatchStars[]) {
  const n = batches.length;
  return batches.map((b, i) => {
    const rand = rng(hash(`batch-${b.batch}`));
    const cx = 70 + (i * (W - 140)) / Math.max(1, n - 1) + (rand() - 0.5) * 18;
    const cy = H / 2 + Math.sin(i * 1.05 + 0.6) * 150 + (rand() - 0.5) * 40;
    const R = 38 + Math.min(26, b.count * 2.4);
    const stars = Array.from({ length: b.count }, () => {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * R;
      return { x: r1(cx + Math.cos(a) * r), y: r1(cy + Math.sin(a) * r * 0.85), s: r1(1.8 + rand() * 2.4), d: r1(rand() * 4) };
    });
    // Constellation line: nearest-neighbour walk from the left-most star.
    const left = [...stars].sort((p, q) => p.x - q.x);
    const path = left.length ? [left.shift()!] : [];
    while (left.length) {
      const cur = path[path.length - 1];
      let best = 0;
      let bd = Infinity;
      left.forEach((p, k) => {
        const d = (p.x - cur.x) ** 2 + (p.y - cur.y) ** 2;
        if (d < bd) {
          bd = d;
          best = k;
        }
      });
      path.push(left.splice(best, 1)[0]);
    }
    const d = path.map((p, k) => `${k ? "L" : "M"}${p.x} ${p.y}`).join("");
    const top = Math.min(...stars.map((s) => s.y), cy);
    return { ...b, cx: r1(cx), cy: r1(cy), stars, d, labelY: r1(top - 18) };
  });
}

const FIELD = (() => {
  const rand = rng(20130401);
  return Array.from({ length: 220 }, () => ({ x: r1(rand() * W), y: r1(rand() * H), r: r1(0.4 + rand() * 1.1), o: r1(0.15 + rand() * 0.5) }));
})();

export default function Constellation({ batches, total }: { batches: BatchStars[]; total: number }) {
  const sky = useMemo(() => layout(batches), [batches]);
  const [active, setActive] = useState<number | null>(null);
  const [auto, setAuto] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || prefersReducedMotion()) return;
    let i = 0;
    const t = window.setInterval(() => {
      setAuto(sky[i % sky.length].batch);
      i++;
    }, 2600);
    return () => window.clearInterval(t);
  }, [paused, sky]);

  const lit = active ?? (paused ? null : auto);
  const info = sky.find((b) => b.batch === lit);

  const enter = (b: number) => {
    setPaused(true);
    setActive(b);
  };
  const leave = () => {
    setActive(null);
    setPaused(false);
  };

  return (
    <div className="al-sky" data-lit={lit ?? undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} className="al-sky__svg" role="group" aria-label={`Constellation of ${total} demo alumni grouped by batch`}>
        <defs>
          <radialGradient id="al-star-glow">
            <stop offset="0" stopColor="#ffe9c7" stopOpacity=".9" />
            <stop offset="1" stopColor="#D39550" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g aria-hidden className="al-sky__field">
          {FIELD.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />
          ))}
        </g>
        {sky.map((b) => {
          const on = lit === b.batch;
          return (
            <Link
              key={b.batch}
              href={`/alumni/portal/batch/${b.batch}`}
              className="al-sky__batch"
              data-on={on || undefined}
              aria-label={`Class of ${b.batch}: ${b.count} alumni. Open the batch page (sign in required)`}
              onMouseEnter={() => enter(b.batch)}
              onMouseLeave={leave}
              onFocus={() => enter(b.batch)}
              onBlur={leave}
            >
              <circle cx={b.cx} cy={b.cy} r="70" fill="transparent" />
              <circle cx={b.cx} cy={b.cy} r="62" fill="url(#al-star-glow)" className="al-sky__halo" />
              <path d={b.d} className="al-sky__trace" />
              <path d={b.d} className="al-sky__line" pathLength={1} />
              {b.stars.map((s, k) => (
                <circle key={k} cx={s.x} cy={s.y} r={s.s} className="al-sky__star" style={{ animationDelay: `${s.d}s` }} />
              ))}
              {b.stars[0] && (
                <path
                  className="al-sky__flare"
                  d={`M${b.stars[0].x - 11} ${b.stars[0].y}h22M${b.stars[0].x} ${b.stars[0].y - 11}v22`}
                />
              )}
              <text x={b.cx} y={b.labelY} textAnchor="middle" className="al-sky__label">
                {yy(b.batch)}
              </text>
            </Link>
          );
        })}
      </svg>
      <p className="al-sky__readout" aria-hidden>
        {info ? (
          <>
            <span className="al-sky__yr">Class of {info.batch}</span>
            <span>
              {info.count} {info.count === 1 ? "star" : "stars"} · {info.cities.slice(0, 3).join(" · ")}
            </span>
          </>
        ) : (
          <>
            <span className="al-sky__yr">{total} stars</span>
            <span>Hover a batch to light it</span>
          </>
        )}
      </p>
      <p className="sr-only" aria-live="polite">
        {active ? `Class of ${active}: ${sky.find((b) => b.batch === active)?.count ?? 0} alumni` : ""}
      </p>
    </div>
  );
}
