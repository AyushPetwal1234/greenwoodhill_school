"use client";

import Image from "next/image";
import clsx from "clsx";
import { img } from "@/content/media";

/* ───────────────────────── helpers ───────────────────────── */

let firstVisitCache: boolean | null = null;
/** True only on the first page view of this browser session (preloader + long intro). */
export function isFirstVisit(): boolean {
  if (typeof window === "undefined") return true;
  if (firstVisitCache !== null) return firstVisitCache;
  try {
    firstVisitCache = !sessionStorage.getItem("c-preloaded");
    sessionStorage.setItem("c-preloaded", "1");
  } catch {
    firstVisitCache = true;
  }
  return firstVisitCache;
}

/** Open a leader's desk message from anywhere on the page. */
export function openDesk(id: string) {
  window.dispatchEvent(new CustomEvent("c:desk", { detail: id }));
}

/** Roman numerals for volume numbers and the seal (e.g. 2013 → MMXIII). */
export function toRoman(n: number): string {
  const table: [number, string][] = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
    [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ];
  let out = "";
  let v = Math.max(0, Math.floor(n));
  for (const [k, s] of table) {
    while (v >= k) {
      out += s;
      v -= k;
    }
  }
  return out;
}

/** Initials for a monogram portrait: "Mr. Girish Ahuja" → "GA". */
export function initialsOf(name: string): string {
  return name
    .replace(/^(mr|mrs|ms|miss|dr|prof)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase())
    .slice(0, 2)
    .join("");
}

/** True when the media registry has a photo for this key (img() throws on unknown keys). */
export function hasPhoto(k: string | null | undefined): k is string {
  if (!k) return false;
  try {
    img(k);
    return true;
  } catch {
    return false;
  }
}

/* ───────────────────────── atoms ───────────────────────── */

export function Label({ hi, en, className, tone = "gold" }: { hi?: string; en: string; className?: string; tone?: "gold" | "ink" | "light" }) {
  return (
    <p className={clsx("c-label", `c-label--${tone}`, className)}>
      {hi && (
        <span lang="hi" className="c-label__hi">
          {hi}
        </span>
      )}
      {hi && <span aria-hidden className="c-label__sep" />}
      <span>{en}</span>
    </p>
  );
}

type PhotoProps = {
  k: string;
  sizes: string;
  className?: string;
  fill?: boolean;
  preload?: boolean;
  /** Load immediately (images inside pinned / stacked / scaled layers must never pop in mid-transition). */
  eager?: boolean;
  alt?: string;
  style?: React.CSSProperties;
};

/** School photo from the media registry. */
export function Photo({ k, sizes, className, fill = true, preload, eager, alt, style }: PhotoProps) {
  const m = img(k);
  const loading = preload || eager ? "eager" : undefined;
  if (fill) {
    return <Image src={m.src} alt={alt ?? m.alt} fill sizes={sizes} className={className} loading={loading} fetchPriority={preload ? "high" : undefined} style={style} />;
  }
  return <Image src={m.src} alt={alt ?? m.alt} width={m.width} height={m.height} sizes={sizes} className={className} loading={loading} fetchPriority={preload ? "high" : undefined} style={style} />;
}

/* ───────────────────────── icons ───────────────────────── */

const P: Record<string, React.ReactNode> = {
  trophy: (
    <>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M17 6h3a3 3 0 0 1-3 4M7 6H4a3 3 0 0 0 3 4" />
    </>
  ),
  cap: (
    <>
      <path d="m2 9 10-5 10 5-10 5L2 9Z" />
      <path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  bell: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </>
  ),
  doc: (
    <>
      <path d="M14 3H6v18h12V7l-4-4Z" />
      <path d="M14 3v4h4M9 12h6M9 16h6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  arrowL: <path d="M19 12H5M11 6l-6 6 6 6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  play: <path d="M8 5v14l11-7L8 5Z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <path d="M8 5v14M16 5v14" strokeWidth="3" />
    </>
  ),
  menu: <path d="M4 8h16M4 16h16" />,
  down: <path d="M12 5v14M6 13l6 6 6-6" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="1" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  phone: <path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2Z" />,
  pin: (
    <>
      <path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12Z" />
      <circle cx="12" cy="9" r="2.5" />
    </>
  ),
  facebook: <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z" />,
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" />
    </>
  ),
  youtube: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="4" />
      <path d="m10 9 5 3-5 3V9Z" fill="currentColor" />
    </>
  ),
  linkedin: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M7 10v7M7 7v.01M11 17v-7M11 13a3 3 0 0 1 6 0v4" />
    </>
  ),
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  book: (
    <>
      <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z" />
      <path d="M4 19a2 2 0 0 1 2-2h13" />
    </>
  ),
  meal: (
    <>
      <path d="M3 13h18a9 9 0 0 1-18 0Z" />
      <path d="M8 9c0-2 2-2 2-4M12 9c0-2 2-2 2-4M16 9c0-2 2-2 2-4" />
    </>
  ),
  ball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m12 7 4 3-1.5 5h-5L8 10l4-3ZM12 3v4M21 10l-5 0M15 21l-1-6M3 10h5M9 21l1-6" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  bus: (
    <>
      <rect x="4" y="3" width="16" height="15" rx="3" />
      <path d="M4 11h16M8 21v-3M16 21v-3M8 15h.01M16 15h.01" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  flask: <path d="M9 3h6M10 3v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-10V3M7 15h10" />,
  monitor: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="1" />
      <path d="M8 20h8M12 16v4" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ),
  star: <path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7L12 3Z" />,
  heart: <path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11Z" />,
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
};

export function Icon({ name, className, size = 20 }: { name: string; className?: string; size?: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={clsx("c-icon", className)}
    >
      {P[name] ?? P.arrow}
    </svg>
  );
}

/** Static gold crest, used as the 3D fallback and as a small mark. */
export function CrestMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 140" className={clsx("c-crestmark", className)} aria-hidden>
      <defs>
        <linearGradient id="c-gold-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3DDA4" />
          <stop offset=".45" stopColor="#C99A4B" />
          <stop offset=".7" stopColor="#E2C27F" />
          <stop offset="1" stopColor="#8A6424" />
        </linearGradient>
      </defs>
      <path className="c-draw" pathLength={1} d="M10 16 Q60 4 110 16 V70 C110 100 86 120 60 134 C34 120 10 100 10 70 Z" fill="none" stroke="url(#c-gold-g)" strokeWidth="3" />
      <path d="M18 22 Q60 12 102 22 V70 C102 95 82 112 60 124 C38 112 18 95 18 70 Z" fill="#0E3A2C" stroke="url(#c-gold-g)" strokeWidth=".8" />
      {/* G and H, the letters on the school crest */}
      <text x="60" y="86" textAnchor="middle" fill="url(#c-gold-g)" style={{ font: "600 40px var(--font-cormorant), serif" }}>
        GH
      </text>
      {Array.from({ length: 7 }).map((_, i) => {
        const a = Math.PI * (1.15 + (0.7 * i) / 6);
        const x = 60 + 30 * Math.cos(a);
        const y = 62 + 30 * Math.sin(a);
        return <circle key={i} cx={x} cy={y} r="1.8" fill="url(#c-gold-g)" />;
      })}
    </svg>
  );
}

/* ───────────────────────── illustrated panels (no school photo exists) ───────────────────────── */

/** Warm line-art for a meal: a thali with steam, drawn in gold. Kept only as a fallback for a card titled
    about food; Greenwood's school-day cards make no meal claims. Never a stock photo. */
export function MealsArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 300" className={clsx("c-art", className)} aria-hidden preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="c-meal-bg" cx="50%" cy="60%" r="70%">
          <stop offset="0" stopColor="#7a4a1c" />
          <stop offset=".55" stopColor="#3a2410" />
          <stop offset="1" stopColor="#140d06" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill="url(#c-meal-bg)" />
      <g fill="none" stroke="#E2C27F" strokeLinecap="round">
        <ellipse cx="200" cy="190" rx="120" ry="44" strokeWidth="1.6" />
        <ellipse cx="200" cy="186" rx="104" ry="36" strokeWidth=".8" opacity=".6" />
        <ellipse cx="160" cy="178" rx="26" ry="10" strokeWidth="1.2" />
        <ellipse cx="226" cy="172" rx="22" ry="8" strokeWidth="1.2" />
        <ellipse cx="250" cy="196" rx="24" ry="9" strokeWidth="1.2" />
        <path d="M128 196c14 10 40 12 60 6" strokeWidth="1.2" />
        <path className="c-art__steam" d="M160 160c-8-14 8-20 0-36M226 154c-8-14 8-20 0-36M250 176c-8-14 8-20 0-36" strokeWidth="1.2" opacity=".7" />
      </g>
      {Array.from({ length: 18 }).map((_, i) => (
        <circle key={i} cx={30 + ((i * 53) % 340)} cy={30 + ((i * 37) % 90)} r={i % 3 ? 1 : 1.6} fill="#E2C27F" opacity={0.25 + (i % 4) * 0.1} />
      ))}
    </svg>
  );
}

/** Line-art for Transport: a school bus on a gold route line through the valley. */
export function TransportArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 300" className={clsx("c-art", className)} aria-hidden preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="c-bus-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#123f30" />
          <stop offset="1" stopColor="#06140f" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#c-bus-bg)" />
      <path d="M0 150 L60 100 L110 135 L170 80 L230 128 L290 90 L350 130 L400 105 V300 H0Z" fill="#0a2e22" opacity=".9" />
      <path d="M0 150 L60 100 L110 135 L170 80 L230 128 L290 90 L350 130 L400 105" fill="none" stroke="#E2C27F" strokeWidth=".8" opacity=".5" />
      <path className="c-art__route" d="M-10 250 C 80 220, 140 260, 220 230 S 360 200, 420 215" fill="none" stroke="#E2C27F" strokeWidth="1.4" strokeDasharray="6 8" />
      <g className="c-art__bus" fill="none" stroke="#E2C27F" strokeWidth="1.6" strokeLinejoin="round">
        <rect x="150" y="176" width="110" height="48" rx="8" fill="#0e3a2c" />
        <path d="M150 196h110M170 176v20M195 176v20M220 176v20M245 176v20" strokeWidth="1" />
        <circle cx="174" cy="226" r="9" fill="#06140f" />
        <circle cx="236" cy="226" r="9" fill="#06140f" />
      </g>
      <circle cx="330" cy="70" r="16" fill="none" stroke="#E2C27F" strokeWidth="1" opacity=".6" />
    </svg>
  );
}

/* ── School-day line-art set ─────────────────────────────────────────────────
   One illustrated family for all the school-day cards (timings, transport, safety, activities;
   no photos mixed in): gold line drawing on a deep green or warm amber field, with drifting dust. */
type Tone = "green" | "amber";
function ArtFrame({ id, tone, children, className }: { id: string; tone: Tone; children: React.ReactNode; className?: string }) {
  const stops = tone === "amber" ? ["#7a4a1c", "#3a2410", "#140d06"] : ["#1b5a43", "#0e3a2c", "#06140f"];
  return (
    <svg viewBox="0 0 400 300" className={clsx("c-art", className)} aria-hidden preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={id} cx="50%" cy="45%" r="75%">
          <stop offset="0" stopColor={stops[0]} />
          <stop offset=".55" stopColor={stops[1]} />
          <stop offset="1" stopColor={stops[2]} />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id})`} />
      {Array.from({ length: 16 }).map((_, i) => (
        <circle key={i} className="c-art__dust" cx={24 + ((i * 59) % 352)} cy={20 + ((i * 41) % 110)} r={i % 3 ? 1 : 1.6} fill="#E2C27F" opacity={0.2 + (i % 4) * 0.1} />
      ))}
      <g fill="none" stroke="#E2C27F" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

/** Guided study: an open book under a desk lamp's cone of light. */
export function StudyArt({ className }: { className?: string }) {
  return (
    <ArtFrame id="c-art-study" tone="green" className={className}>
      <path className="c-art__glow" d="M268 92 L196 196 H352 Z" fill="#E2C27F" stroke="none" opacity=".08" />
      <path d="M300 60 L268 92 M300 60 L330 112 M330 112 L352 196" strokeWidth="1.4" />
      <path d="M252 84 l32 -8 l-8 28 z" strokeWidth="1.4" />
      <path d="M332 196 h40" strokeWidth="1.4" />
      <path d="M60 210 H360" strokeWidth=".8" opacity=".5" />
      <path d="M200 206 C 170 192, 128 190, 96 198 V 150 C 128 142, 170 144, 200 158 Z" strokeWidth="1.5" />
      <path d="M200 206 C 230 192, 272 190, 304 198 V 150 C 272 142, 230 144, 200 158 Z" strokeWidth="1.5" />
      <path d="M112 162c22-5 44-4 72 4M112 174c22-5 44-4 72 4M112 186c22-5 44-4 72 4M216 166c28-8 50-9 72-4M216 178c28-8 50-9 72-4" strokeWidth=".8" opacity=".6" />
      <path className="c-art__pencil" d="M70 196 l40 -28 l6 6 l-40 28 z M70 196 l-4 8 l10 -2" strokeWidth="1.1" />
    </ArtFrame>
  );
}

/** Sport & activities: a football mid-flight into a goal, with motion arcs. */
export function SportArt({ className }: { className?: string }) {
  return (
    <ArtFrame id="c-art-sport" tone="green" className={className}>
      <path d="M220 214 V 110 H 360 V 214" strokeWidth="1.6" />
      <path d="M220 110 L 244 132 H 352 L 360 110 M244 132 V 214 M352 132 V 214" strokeWidth=".9" opacity=".7" />
      {Array.from({ length: 6 }).map((_, i) => (
        <path key={i} d={`M${244 + i * 18} 132 V 214`} strokeWidth=".5" opacity=".35" />
      ))}
      {Array.from({ length: 4 }).map((_, i) => (
        <path key={`h${i}`} d={`M244 ${152 + i * 18} H 352`} strokeWidth=".5" opacity=".35" />
      ))}
      <path d="M30 214 H 380" strokeWidth=".9" opacity=".5" />
      <path className="c-art__arc" d="M60 200 C 100 120, 150 110, 182 150" strokeWidth="1" strokeDasharray="4 7" opacity=".7" />
      <g className="c-art__ball">
        <circle cx="190" cy="160" r="20" strokeWidth="1.5" />
        <path d="M190 150 l9 6 -3 10 h-12 l-3 -10 z M190 140 v10 M199 156 l10 -4 M196 166 l6 9 M184 166 l-6 9 M181 156 l-10 -4" strokeWidth="1" />
      </g>
    </ArtFrame>
  );
}

/** Arts & activities: an easel with a painting, a brush, and music notes drifting up. */
export function ArtsArt({ className }: { className?: string }) {
  return (
    <ArtFrame id="c-art-arts" tone="amber" className={className}>
      <path d="M150 232 L188 92 M250 232 L212 92 M200 86 V 236" strokeWidth="1.5" />
      <rect x="146" y="104" width="108" height="80" rx="2" strokeWidth="1.5" fill="#140d06" />
      <path d="M156 170 C 174 146, 194 156, 208 140 S 236 130, 244 122" strokeWidth="1" opacity=".7" />
      <circle cx="174" cy="130" r="9" strokeWidth="1" opacity=".7" />
      <path d="M138 192 H 262" strokeWidth="1.3" />
      <path className="c-art__pencil" d="M286 216 l38 -44 l6 5 l-38 44 z M286 216 l-3 9 l9 -4" strokeWidth="1.1" />
      <g className="c-art__steam" strokeWidth="1.3" opacity=".8">
        <path d="M98 152 V 112 l24 -7 V 145" />
        <ellipse cx="91" cy="152" rx="7" ry="5" />
        <ellipse cx="115" cy="145" rx="7" ry="5" />
        <path d="M72 104 V 76" />
        <ellipse cx="66" cy="104" rx="6" ry="4.5" />
      </g>
      <path d="M40 236 H 360" strokeWidth=".8" opacity=".45" />
    </ArtFrame>
  );
}

/** Timings: a wall clock ticking through the school day, with a lit window beside it. */
export function CareArt({ className }: { className?: string }) {
  return (
    <ArtFrame id="c-art-care" tone="amber" className={className}>
      <circle cx="160" cy="150" r="62" strokeWidth="1.6" />
      <circle cx="160" cy="150" r="54" strokeWidth=".7" opacity=".5" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const r1 = i % 3 ? 46 : 42;
        return <path key={i} d={`M${(160 + Math.sin(a) * r1).toFixed(1)} ${(150 - Math.cos(a) * r1).toFixed(1)} L${(160 + Math.sin(a) * 52).toFixed(1)} ${(150 - Math.cos(a) * 52).toFixed(1)}`} strokeWidth={i % 3 ? 0.8 : 1.4} />;
      })}
      <path d="M160 150 L 182 162" strokeWidth="2" />
      <path className="c-art__hand" d="M160 150 L 160 106" strokeWidth="1.2" />
      <circle cx="160" cy="150" r="3" fill="#E2C27F" stroke="none" />
      <rect x="262" y="96" width="70" height="96" rx="35" strokeWidth="1.3" />
      <path d="M297 96 V 192 M262 140 H 332" strokeWidth=".8" opacity=".6" />
      <rect className="c-art__glow" x="266" y="100" width="62" height="88" rx="31" fill="#E2C27F" stroke="none" opacity=".1" />
      <path d="M40 232 H 360" strokeWidth=".8" opacity=".45" />
    </ArtFrame>
  );
}

/** Safety: the school gate under an arch, with a shield-and-tick on the pillar. */
export function SafetyArt({ className }: { className?: string }) {
  return (
    <ArtFrame id="c-art-safe" tone="amber" className={className}>
      <path d="M110 220 V 110 h26 V 220 M264 220 V 110 h26 V 220" strokeWidth="1.5" />
      <path d="M104 110 h38 M258 110 h38" strokeWidth="1.5" />
      <path d="M136 120 C 170 70, 230 70, 264 120" strokeWidth="1.4" />
      <path d="M136 132 C 170 88, 230 88, 264 132" strokeWidth=".8" opacity=".6" />
      {Array.from({ length: 9 }).map((_, i) => (
        <path key={i} d={`M${148 + i * 13} ${(122 - 36 * Math.sin((Math.PI * (12 + i * 13)) / 128)).toFixed(1)} V 220`} strokeWidth="1" opacity=".85" />
      ))}
      <path d="M140 170 H 260 M140 206 H 260" strokeWidth=".9" />
      <path d="M200 140 c 14 6 24 6 30 4 v 18 c 0 16 -14 26 -30 32 c -16 -6 -30 -16 -30 -32 v -18 c 6 2 16 2 30 -4z" strokeWidth="1.6" fill="#140d06" />
      <path className="c-art__tick" d="M188 166 l9 9 l17 -18" strokeWidth="2" />
      <path d="M40 220 H 360" strokeWidth=".8" opacity=".45" />
    </ArtFrame>
  );
}
