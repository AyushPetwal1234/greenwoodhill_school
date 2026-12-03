import { useId } from "react";
import { school } from "@/content/school";

/**
 * Direction B's own flat illustration set for the school day: objects, never people.
 * Soft daylight palette on a tinted gradient; gentle CSS loops (classes `da-*` in b.css),
 * switched off under prefers-reduced-motion. All drawn on a 320×200 canvas, content kept
 * inside x 40–280 so a 4:3 crop still shows everything.
 */
export type ArtKind = "bell" | "tiffin" | "study" | "sport" | "clubs" | "home" | "care" | "bus" | "safety";

const G = "#0E5C3E"; // deep green
const GREEN = "#018349"; // school green
const SUN = "#F2C14E";
const OR = "#EF6136";
const W = "#FFFFFF";
const SAGE = "#DFE9E2";
const MIST = "#E1EBF0";
const SAND = "#F3E9D8";

const BG: Record<ArtKind, [string, string]> = {
  bell: ["#FBF6EC", SAND],
  tiffin: ["#FCF5E8", "#F1E2C6"],
  study: ["#F5F9FB", MIST],
  sport: ["#F4F8F5", SAGE],
  clubs: ["#F6F3EC", "#E9E3F0"],
  home: ["#FBF3E6", "#F3DCC4"],
  care: ["#F5F9F6", SAGE],
  bus: ["#F4F8FA", MIST],
  safety: ["#F7F9F4", "#D9E7DD"],
};

function Bell() {
  return (
    <>
      <rect x="146" y="22" width="28" height="8" rx="4" fill={G} />
      <rect x="157" y="28" width="6" height="16" fill={G} />
      <g className="da-swing" style={{ transformOrigin: "160px 40px" }}>
        <path d="M126 112 Q126 46 160 46 Q194 46 194 112 L204 124 H116 Z" fill={GREEN} />
        <path d="M140 70 Q146 56 160 54" stroke={W} strokeOpacity=".45" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="160" cy="132" r="9" fill={SUN} />
      </g>
      <g fill="none" stroke={GREEN} strokeWidth="4" strokeLinecap="round" className="da-pulse">
        <path d="M98 70 Q88 86 98 104" />
        <path d="M82 62 Q66 86 82 112" strokeOpacity=".5" />
        <path d="M222 70 Q232 86 222 104" />
        <path d="M238 62 Q254 86 238 112" strokeOpacity=".5" />
      </g>
      <rect x="40" y="160" width="240" height="6" rx="3" fill={G} opacity=".12" />
    </>
  );
}

function Tiffin() {
  return (
    <>
      <ellipse cx="160" cy="168" rx="92" ry="9" fill={G} opacity=".1" />
      <path d="M128 50 Q128 30 160 30 Q192 30 192 50" fill="none" stroke="#9AA9A0" strokeWidth="6" strokeLinecap="round" />
      {[
        [56, GREEN],
        [88, "#C8D3CC"],
        [120, "#B9C6BE"],
      ].map(([y, c]) => (
        <g key={y as number}>
          <rect x="112" y={y as number} width="96" height="30" rx="10" fill={c as string} />
          <rect x="112" y={(y as number) + 4} width="96" height="5" fill={W} opacity=".35" />
        </g>
      ))}
      <rect x="106" y="146" width="108" height="12" rx="6" fill="#8E9C93" />
      <g fill="none" stroke={OR} strokeWidth="3.5" strokeLinecap="round" opacity=".75">
        <path className="da-steam" d="M142 44 q-8 -10 0 -18 q8 -8 0 -18" />
        <path className="da-steam da-d2" d="M178 44 q-8 -10 0 -18 q8 -8 0 -18" />
      </g>
      <circle cx="244" cy="146" r="16" fill={OR} />
      <path d="M244 130 q4 -8 12 -8" stroke={G} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M232 122 q6 -2 10 4 q-6 2 -10 -4Z" fill={GREEN} />
      <path d="M60 158 h28 l-4 -34 h-20 Z" fill={W} />
      <rect x="64" y="132" width="20" height="22" fill={MIST} />
    </>
  );
}

function Study() {
  return (
    <>
      <rect x="40" y="150" width="240" height="10" rx="5" fill={G} opacity=".14" />
      <path d="M70 146 L160 128 L250 146 L250 70 L160 52 L70 70 Z" fill={W} />
      <path d="M160 52 V128" stroke="#D5DED8" strokeWidth="2" />
      <g stroke={MIST} strokeWidth="3" strokeLinecap="round">
        <path d="M86 84 L146 72" />
        <path d="M86 98 L146 86" />
        <path d="M86 112 L146 100" />
      </g>
      <g stroke={GREEN} strokeWidth="3" strokeLinecap="round">
        <path className="da-write" d="M174 72 L234 84" />
        <path className="da-write da-d2" d="M174 86 L234 98" />
        <path className="da-write da-d3" d="M174 100 L214 108" />
      </g>
      <g className="da-bob">
        <rect x="216" y="40" width="10" height="70" rx="3" fill={SUN} transform="rotate(32 221 75)" />
        <path d="M241 102 l-6 14 l-2 -15 Z" fill={G} />
      </g>
      <rect x="52" y="122" width="44" height="10" rx="3" fill={GREEN} />
      <rect x="56" y="112" width="40" height="10" rx="3" fill={OR} opacity=".85" />
      <circle cx="248" cy="132" r="8" fill={SUN} opacity=".9" />
    </>
  );
}

function Sport() {
  return (
    <>
      <path d="M0 150 Q160 132 320 150 V200 H0Z" fill={GREEN} opacity=".18" />
      <path d="M40 162 H280" stroke={W} strokeWidth="3" strokeDasharray="10 10" />
      {[70, 110, 210, 250].map((x) => (
        <path key={x} d={`M${x - 9} 156 L${x} 132 L${x + 9} 156 Z`} fill={OR} opacity=".85" />
      ))}
      <g className="da-bounce">
        <circle cx="160" cy="96" r="24" fill={W} />
        <path d="M160 82 l10 7 -4 12 h-12 l-4 -12Z" fill={G} />
        <path d="M160 72 v10 M170 89 l12 -4 M166 101 l6 10 M154 101 l-6 10 M150 89 l-12 -4" stroke={G} strokeWidth="2" />
      </g>
      <ellipse className="da-shadow" cx="160" cy="152" rx="20" ry="4" fill={G} opacity=".18" />
      <g fill="none" stroke={GREEN} strokeWidth="3" strokeLinecap="round" opacity=".5">
        <path d="M118 84 h-22 M122 98 h-30 M118 112 h-18" />
      </g>
    </>
  );
}

function Clubs() {
  return (
    <>
      <rect x="56" y="116" width="208" height="44" rx="8" fill={W} />
      {Array.from({ length: 10 }).map((_, i) => (
        <rect key={i} x={60 + i * 20.4} y="120" width="18" height="36" rx="3" fill={i === 4 ? SAGE : "#F4F6F3"} />
      ))}
      {[0, 1, 3, 4, 5, 7, 8].map((i) => (
        <rect key={i} x={73 + i * 20.4} y="120" width="11" height="22" rx="2" fill={G} />
      ))}
      <g fill={GREEN}>
        <g className="da-float">
          <circle cx="104" cy="88" r="8" />
          <rect x="110" y="50" width="4" height="40" />
          <path d="M110 50 q16 6 18 20 q-6 -10 -18 -12Z" />
        </g>
        <g className="da-float da-d2" fill={OR}>
          <circle cx="172" cy="74" r="7" />
          <circle cx="204" cy="68" r="7" />
          <rect x="177" y="38" width="4" height="36" />
          <rect x="209" y="32" width="4" height="36" />
          <path d="M177 38 L213 32 V40 L177 46Z" />
        </g>
      </g>
      <circle className="da-float da-d3" cx="246" cy="64" r="6" fill={SUN} />
    </>
  );
}

function Home() {
  return (
    <>
      <circle cx="232" cy="96" r="30" fill={OR} opacity=".85" />
      <path d="M0 120 Q160 104 320 120 V200 H0Z" fill={GREEN} opacity=".22" />
      <path d="M120 200 L150 122 H170 L200 200Z" fill="#B9C2BC" />
      <path d="M160 190 V176 M160 164 V152 M160 142 V134" stroke={W} strokeWidth="3" />
      <g transform="translate(0 16)">
      <rect x="66" y="66" width="14" height="80" fill={G} />
      <rect x="240" y="66" width="14" height="80" fill={G} />
      <path d="M66 70 Q160 30 254 70" fill="none" stroke={G} strokeWidth="10" />
      <rect x="140" y="38" width="40" height="18" rx="9" fill={SUN} />
      <text x="160" y="51" textAnchor="middle" fontFamily="var(--font-instrument)" fontWeight="600" fontSize="12" fill={G}>
        {school.short}
      </text>
      </g>
      <g className="da-roll-slow">
        <rect x="90" y="140" width="34" height="18" rx="5" fill={SUN} />
        <circle cx="98" cy="160" r="4" fill={G} />
        <circle cx="116" cy="160" r="4" fill={G} />
      </g>
    </>
  );
}

function Care() {
  return (
    <>
      <rect x="92" y="34" width="120" height="140" rx="12" fill={W} />
      <rect x="128" y="26" width="48" height="18" rx="6" fill={G} />
      {[64, 92, 120, 148].map((y, i) => (
        <g key={y}>
          <rect x="110" y={y - 9} width="18" height="18" rx="5" fill={SAGE} />
          <path className={`da-tick da-d${i + 1}`} d={`M114 ${y} l4 4 l8 -9`} stroke={GREEN} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="138" y={y - 3} width={i % 2 ? 46 : 58} height="6" rx="3" fill={MIST} />
        </g>
      ))}
      <circle cx="244" cy="84" r="26" fill={W} />
      <circle cx="244" cy="84" r="20" fill="none" stroke={SAGE} strokeWidth="3" />
      <path className="da-hand" d="M244 84 V70" stroke={G} strokeWidth="3.5" strokeLinecap="round" style={{ transformOrigin: "244px 84px" }} />
      <path d="M244 84 l9 6" stroke={OR} strokeWidth="3.5" strokeLinecap="round" />
      <path className="da-pulse" d="M66 132 c-10 -10 -22 2 -12 14 l12 12 l12 -12 c10 -12 -2 -24 -12 -14Z" fill={OR} opacity=".85" />
    </>
  );
}

function Bus() {
  return (
    <>
      <path d="M0 150 H320 V200 H0Z" fill="#C9D3CD" />
      <g className="da-road">
        {Array.from({ length: 10 }).map((_, i) => (
          <rect key={i} x={i * 40} y="170" width="22" height="4" rx="2" fill={W} />
        ))}
      </g>
      <circle cx="252" cy="52" r="14" fill={SUN} />
      <g className="da-roll">
        <rect x="74" y="78" width="168" height="66" rx="16" fill={SUN} />
        <rect x="74" y="122" width="168" height="8" fill={OR} opacity=".7" />
        {[90, 124, 158].map((x) => (
          <rect key={x} x={x} y="90" width="26" height="22" rx="5" fill={W} />
        ))}
        <rect x="196" y="90" width="34" height="40" rx="6" fill={W} />
        <text x="122" y="120" fontFamily="var(--font-plex-mono)" fontSize="8" letterSpacing="1.3" fill={G}>
          {`${school.short} ${school.city}`.toUpperCase()}
        </text>
        <g className="da-wheel" style={{ transformOrigin: "104px 146px" }}>
          <circle cx="104" cy="146" r="12" fill={G} />
          <path d="M98 146 h12" stroke={W} strokeWidth="2.5" />
        </g>
        <g className="da-wheel" style={{ transformOrigin: "212px 146px" }}>
          <circle cx="212" cy="146" r="12" fill={G} />
          <path d="M206 146 h12" stroke={W} strokeWidth="2.5" />
        </g>
      </g>
    </>
  );
}

function Safety() {
  return (
    <>
      <g className="da-pulse">
        <path d="M160 28 L210 46 V92 C210 126 188 148 160 160 C132 148 110 126 110 92 V46 Z" fill={GREEN} />
        <path d="M160 40 L198 54 V92 C198 118 182 136 160 146 Z" fill={W} opacity=".14" />
      </g>
      <path d="M140 94 l14 14 l28 -30" stroke={W} strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g>
        <rect x="56" y="104" width="38" height="54" rx="8" fill={W} />
        <rect x="62" y="112" width="26" height="14" rx="4" fill={MIST} />
        <rect x="62" y="132" width="20" height="4" rx="2" fill={SAGE} />
        <rect x="62" y="140" width="14" height="4" rx="2" fill={SAGE} />
        <path d="M75 104 V84" stroke={OR} strokeWidth="4" />
      </g>
      <g>
        <path d="M236 116 v-12 a14 14 0 0 1 28 0 v12" fill="none" stroke={G} strokeWidth="6" />
        <rect x="228" y="114" width="44" height="38" rx="9" fill={SUN} />
        <circle cx="250" cy="130" r="5" fill={G} />
        <rect x="248" y="132" width="4" height="10" rx="2" fill={G} />
      </g>
    </>
  );
}

const ART: Record<ArtKind, () => React.JSX.Element> = {
  bell: Bell,
  tiffin: Tiffin,
  study: Study,
  sport: Sport,
  clubs: Clubs,
  home: Home,
  care: Care,
  bus: Bus,
  safety: Safety,
};

export default function DayArt({ kind, className }: { kind: ArtKind; className?: string }) {
  const id = useId().replace(/:/g, "");
  const [a, b] = BG[kind];
  const Draw = ART[kind];
  return (
    <svg viewBox="0 0 320 200" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
      <defs>
        <linearGradient id={`da-${id}`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={a} />
          <stop offset="100%" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill={`url(#da-${id})`} />
      <circle cx="40" cy="30" r="60" fill={W} opacity=".35" />
      <Draw />
    </svg>
  );
}
