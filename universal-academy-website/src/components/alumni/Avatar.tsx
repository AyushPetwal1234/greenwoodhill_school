import { hash, initials } from "@/lib/alumni/util";

/**
 * Generated avatar art for alumni: a monogram on a brand-gradient tile with a geometric motif picked from a
 * seed. Never a photo and never a generated face: the people in the demo do not exist.
 */
const PALETTES: [string, string, string][] = [
  ["#018349", "#D39550", "#f6e3c4"],
  ["#EF6136", "#D39550", "#fff1e6"],
  ["#1c2a55", "#ecbd80", "#fdf0dc"],
  ["#5a2316", "#EF6136", "#ffe7dc"],
  ["#173a52", "#D39550", "#fdf0dc"],
  ["#2a1d3f", "#EF6136", "#ffe7dc"],
  ["#3d2a10", "#D39550", "#fff3df"],
  ["#121a33", "#D39550", "#fdf0dc"],
];

export default function Avatar({ id, name, size = 48, ring = false, className }: { id: string; name: string; size?: number; ring?: boolean; className?: string }) {
  const h = hash(id);
  const [c1, c2, ink] = PALETTES[h % PALETTES.length];
  const motif = (h >>> 3) % 4;
  const rot = ((h >>> 6) % 4) * 90;
  const gid = `av-${id}`;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden
      style={{ borderRadius: "28%", flex: "none", boxShadow: ring ? "0 0 0 2px #070a13, 0 0 0 3.5px rgba(211,149,80,.85)" : undefined }}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c1} />
          <stop offset="1" stopColor={c2} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#${gid})`} />
      <g transform={`rotate(${rot} 32 32)`} fill="none" stroke={ink} strokeOpacity=".22" strokeWidth="1.5">
        {motif === 0 && (
          <>
            <circle cx="64" cy="0" r="22" />
            <circle cx="64" cy="0" r="34" />
            <circle cx="64" cy="0" r="46" />
          </>
        )}
        {motif === 1 && <path d="M-4 44 44 -4M6 58 58 6M20 68 68 20" strokeWidth="6" strokeOpacity=".12" />}
        {motif === 2 && <circle cx="50" cy="14" r="12" fill={ink} fillOpacity=".16" stroke="none" />}
        {motif === 3 && (
          <g fill={ink} fillOpacity=".22" stroke="none">
            {[8, 18, 28].map((y) => [40, 50, 60].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />))}
          </g>
        )}
      </g>
      <text
        x="32"
        y="33"
        textAnchor="middle"
        dominantBaseline="central"
        fill={ink}
        fontFamily="var(--font-instrument), system-ui, sans-serif"
        fontWeight="600"
        fontSize="22"
        letterSpacing=".5"
      >
        {initials(name)}
      </text>
    </svg>
  );
}
