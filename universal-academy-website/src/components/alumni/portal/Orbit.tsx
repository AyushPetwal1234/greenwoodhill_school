"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import clsx from "clsx";
import Avatar from "../Avatar";
import Icon from "../icons";

export type OrbitPerson = { id: string; name: string; title: string; batch: number; place: string };
export type OrbitRing = { batches: number[]; people: OrbitPerson[] };

/** Ring radius (share of the stage width), avatar size and seconds per lap. Outer rings drift slower. */
const RINGS = [
  { r: 27, size: 46, lap: 90 },
  { r: 38, size: 30, lap: 140 },
  { r: 47, size: 22, lap: 200 },
];

const yy = (b: number) => `’${String(b).slice(2)}`;

/**
 * Batch Orbit: the signed-in alumnus at the centre, batch-mates on the inner ring, the batches either side
 * on the outer rings. Only people with "listed" privacy are passed in. Inner-ring nodes are keyboard links;
 * outer-ring nodes are pointer-only shortcuts (the same people are reachable from their batch pages, linked below).
 * The rotation is CSS-only, pauses on hover, focus and the pause button, and is off with reduced motion.
 */
export default function Orbit({ me, rings }: { me: { id: string; name: string; batch: number }; rings: OrbitRing[] }) {
  const [paused, setPaused] = useState(false);
  const outer = [...new Set(rings.slice(1).flatMap((r) => r.batches))].sort();

  return (
    <div className={clsx("ob-orbit", paused && "is-paused")}>
      <div className="ob-orbit__stage">
        <svg className="ob-orbit__lines" viewBox="0 0 100 100" aria-hidden>
          <defs>
            <radialGradient id="ob-core" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#ecbd80" stopOpacity=".35" />
              <stop offset="1" stopColor="#ecbd80" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="20" fill="url(#ob-core)" />
          {RINGS.slice(0, rings.length).map((ring, i) => (
            <circle key={i} cx="50" cy="50" r={ring.r} className={`ob-orbit__line ob-orbit__line--${i}`} />
          ))}
        </svg>

        {rings.map((ring, i) => {
          const cfg = RINGS[i];
          const n = ring.people.length;
          return (
            <div
              key={i}
              className={`ob-ring ob-ring--${i}`}
              style={{ "--lap": `${cfg.lap}s`, "--dir": i % 2 ? "reverse" : "normal" } as CSSProperties}
              aria-hidden={i > 0 || undefined}
            >
              {ring.people.map((p, k) => {
                const a = (360 / Math.max(n, 1)) * k + i * 17 - 90;
                return (
                  <Link
                    key={p.id}
                    href={`/alumni/portal/people/${p.id}`}
                    className="ob-node"
                    data-r={cfg.r}
                    tabIndex={i > 0 ? -1 : undefined}
                    aria-label={i === 0 ? `${p.name}, ${p.title}, Class of ${p.batch}${p.place ? `, ${p.place}` : ""}` : undefined}
                    style={{ "--a": `${a.toFixed(2)}deg`, "--r": cfg.r } as CSSProperties}
                  >
                    {i === 0 && <span className="ob-node__spoke" aria-hidden />}
                    <span className="ob-node__in">
                      <Avatar id={p.id} name={p.name} size={cfg.size} ring={i === 0} />
                      <span className="ob-node__tip" aria-hidden>
                        <b>{p.name}</b>
                        <span>
                          {yy(p.batch)} · {p.title}
                        </span>
                        {p.place && <span className="ob-node__place">{p.place}</span>}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          );
        })}

        <Link href="/alumni/portal/me" className="ob-core" aria-label={`You: ${me.name}, Class of ${me.batch}. Edit your profile`}>
          <span className="ob-core__in">
            <span className="ob-core__halo" aria-hidden />
            <Avatar id={me.id} name={me.name} size={74} ring />
            <span className="ob-core__you" aria-hidden>
              You · {yy(me.batch)}
            </span>
          </span>
        </Link>
      </div>

      <div className="ob-orbit__foot">
        <p className="ob-orbit__legend">
          <span>
            <i className="ob-key ob-key--0" aria-hidden /> Your batch
          </span>
          {outer.length > 0 && (
            <span>
              <i className="ob-key ob-key--1" aria-hidden /> Batches either side:{" "}
              {outer.map((b, k) => (
                <span key={b}>
                  {k > 0 && " "}
                  <Link href={`/alumni/portal/batch/${b}`} className="ob-orbit__batch">
                    {yy(b)}
                    <span className="sr-only"> (Class of {b} batch page)</span>
                  </Link>
                </span>
              ))}
            </span>
          )}
        </p>
        <button type="button" className="ob-iconbtn" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
          <Icon name={paused ? "play" : "pause"} size={14} />
          <span>{paused ? "Play orbit" : "Pause orbit"}</span>
        </button>
      </div>
    </div>
  );
}
