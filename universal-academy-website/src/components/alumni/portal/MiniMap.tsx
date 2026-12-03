import { CITIES, type Alumnus } from "@/content/alumni";
import { r1 } from "@/lib/alumni/util";
import { DOTS, HOME, MAP_W, X0, Y_MAX, latY, lonX } from "../mapgeo";

type Hub = { hub: string; country: string; lat: number; lon: number; mine: number; all: number };

/**
 * "Where your batch is": the dot-matrix world, framed to fit your batch-mates' cities (never narrower than
 * ~60° of longitude), with arcs from Dehradun. The rest of the network shows as faint pins. Cities only
 * count people whose privacy setting shows their city.
 */
export default function MiniMap({ alumni, batch, from }: { alumni: Alumnus[]; batch: number; from?: string }) {
  const hubs = new Map<string, Hub>();
  for (const a of alumni) {
    const c = CITIES.find((x) => x.id === a.city);
    if (!c || !a.privacy.showCity || !a.privacy.listed) continue;
    const h = hubs.get(c.hub) ?? { hub: c.hub, country: c.country, lat: c.lat, lon: c.lon, mine: 0, all: 0 };
    h.all++;
    if (a.batch === batch) h.mine++;
    hubs.set(c.hub, h);
  }
  const list = [...hubs.values()];
  const mine = list.filter((h) => h.mine > 0).sort((a, b) => b.mine - a.mine);
  const countries = new Set(mine.map((h) => h.country)).size;

  // Frame: bounding box of the batch's cities plus home, padded, with a minimum span and the map's aspect.
  const pts = [...mine, { ...HOME }].map((p) => ({ x: lonX(p.lon), y: latY(p.lat) }));
  let x1 = Math.min(...pts.map((p) => p.x));
  let x2 = Math.max(...pts.map((p) => p.x));
  let y1 = Math.min(...pts.map((p) => p.y));
  let y2 = Math.max(...pts.map((p) => p.y));
  const minW = 340;
  const aspect = 0.8;
  let w = Math.max(minW, x2 - x1 + 120);
  let h = Math.max(w * aspect, y2 - y1 + 90);
  w = Math.max(w, h / aspect);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  x1 = Math.max(X0, Math.min(cx - w / 2, X0 + MAP_W - w));
  y1 = Math.max(0, Math.min(cy - h / 2, Y_MAX - h));
  w = Math.min(w, MAP_W);
  h = Math.min(h, Y_MAX);
  x2 = x1 + w;
  y2 = y1 + h;
  const zoom = MAP_W / w; // for stroke sizes
  const home = { x: r1(lonX(HOME.lon)), y: r1(latY(HOME.lat)) };
  const inView = (x: number, y: number) => x >= x1 && x <= x2 && y >= y1 && y <= y2;
  // The land ripples in from your own city (Dehradun if you hide yours). Server HTML has it fully open.
  const fromCity = CITIES.find((c) => c.id === from) ?? HOME;
  const rip = { x: r1(lonX(fromCity.lon)), y: r1(latY(fromCity.lat)) };
  const ripMax = Math.round(Math.hypot(Math.max(rip.x - x1, x2 - rip.x), Math.max(rip.y - y1, y2 - rip.y)) * 1.25);

  return (
    <div className="ob-map">
      <svg
        viewBox={`${r1(x1)} ${r1(y1)} ${r1(w)} ${r1(h)}`}
        className="ob-map__svg"
        style={{ ["--z" as string]: r1(Math.min(zoom, 4)) }}
        role="img"
        aria-label={`Map of your batch: ${mine.map((m) => `${m.hub} ${m.mine}`).join(", ")}`}
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="ob-rip-g">
            <stop offset="0.8" stopColor="#fff" />
            <stop offset="0.9" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="0.95" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="ob-rip" maskUnits="userSpaceOnUse" x={r1(x1)} y={r1(y1)} width={r1(w)} height={r1(h)}>
            <circle className="ob-map__ripple" cx={rip.x} cy={rip.y} r={ripMax} data-max={ripMax} fill="url(#ob-rip-g)" />
          </mask>
        </defs>
        <path d={DOTS} className="ob-map__land" mask="url(#ob-rip)" />
        <g className="ob-map__net">
          {list
            .filter((h) => !h.mine)
            .map((h) => {
              const x = r1(lonX(h.lon));
              const y = r1(latY(h.lat));
              return inView(x, y) ? <circle key={h.hub} cx={x} cy={y} r={3} /> : null;
            })}
        </g>
        <g className="ob-map__arcs">
          {mine
            .filter((m) => m.hub !== "Dehradun")
            .map((m, i) => {
              const x = r1(lonX(m.lon));
              const y = r1(latY(m.lat));
              const d = Math.hypot(x - home.x, y - home.y);
              return (
                <path
                  key={m.hub}
                  d={`M${home.x} ${home.y}Q${r1((x + home.x) / 2)} ${r1((y + home.y) / 2 - Math.max(10, d * 0.35))} ${x} ${y}`}
                  pathLength={1}
                  style={{ animationDelay: `${(0.3 + i * 0.12).toFixed(2)}s` }}
                />
              );
            })}
        </g>
        <g className="ob-map__pins">
          {mine.map((m) => {
            const x = r1(lonX(m.lon));
            const y = r1(latY(m.lat));
            return (
              <g key={m.hub}>
                <circle cx={x} cy={y} r={r1(5 + m.mine * 2.2)} className="ob-map__halo" />
                <circle cx={x} cy={y} r={r1(2.6 + m.mine * 0.9)} className="ob-map__pin" />
              </g>
            );
          })}
          <circle cx={home.x} cy={home.y} r="3.4" className="ob-map__home" />
          <circle cx={home.x} cy={home.y} r="8" className="ob-map__home-ring" />
        </g>
      </svg>
      <ul className="ob-map__list">
        {mine.map((m) => (
          <li key={m.hub}>
            <i aria-hidden />
            {m.hub}
            <b>{m.mine}</b>
          </li>
        ))}
      </ul>
      <p className="al-mono al-dim ob-map__sum">
        {mine.length} {mine.length === 1 ? "city" : "cities"} · {countries} {countries === 1 ? "country" : "countries"} · faint pins: the rest of the network
      </p>
    </div>
  );
}
