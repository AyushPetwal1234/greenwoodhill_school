import { CITIES, type Alumnus } from "@/content/alumni";
import { DOTS, S, X0, Y_MAX, latY, lonX } from "./mapgeo";
import { r1 } from "@/lib/alumni/util";
import { CountUp, InView } from "./motion";

/**
 * Alumni world map: a dot-matrix SVG generated from the embedded land mask, glowing pins per city hub
 * and arcs from Dehradun that draw in when the map scrolls into view. Server-rendered; the only client
 * part is the InView wrapper that triggers the CSS animation.
 */
/** Labels that would collide in north India sit on a side; the list beside the map carries every count. */
const LABEL_SIDE: Record<string, "l" | "r" | "none"> = { "Delhi NCR": "l", London: "l", Dubai: "l", Toronto: "l", Chandigarh: "none", Jaipur: "none", Lucknow: "none", Pune: "none", Hyderabad: "none", Chennai: "none", Kolkata: "none", Dehradun: "none" };

export default function WorldMap({ alumni }: { alumni: Alumnus[] }) {
  const hubs = new Map<string, { hub: string; count: number; lat: number; lon: number; country: string }>();
  for (const a of alumni) {
    const c = CITIES.find((x) => x.id === a.city);
    if (!c || !a.privacy.showCity) continue;
    const h = hubs.get(c.hub) ?? { hub: c.hub, count: 0, lat: c.lat, lon: c.lon, country: c.country };
    h.count++;
    hubs.set(c.hub, h);
  }
  const list = [...hubs.values()].sort((a, b) => b.count - a.count);
  const origin = { x: r1(lonX(78.03)), y: r1(latY(30.32)) };
  const abroad = list.filter((h) => h.country !== "India");
  const countries = new Set(list.map((h) => h.country)).size;

  return (
    <InView className="al-map" aria-labelledby="al-map-title">
      <div className="al-map__head">
        <p className="al-eyebrow">Alumni world map</p>
        <h2 id="al-map-title" className="al-h2">
          From one valley to <em>{countries} countries</em>
        </h2>
        <p className="al-lede">Where the demo batches live and work today. Pins grow with the number of alumni in each city; every arc starts at the school in Dehradun.</p>
      </div>

      <div className="al-map__stage">
        <svg viewBox={`${X0} 0 ${S * 144 - X0} ${Y_MAX}`} className="al-map__svg" role="img" aria-label={`Dot map of the world with alumni in ${list.length} cities, listed beside the map`}>
          <defs>
            <radialGradient id="al-pin-glow">
              <stop offset="0" stopColor="#EF6136" stopOpacity=".55" />
              <stop offset="1" stopColor="#EF6136" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="al-arc" x1="0" x2="1">
              <stop offset="0" stopColor="#D39550" />
              <stop offset="1" stopColor="#EF6136" />
            </linearGradient>
          </defs>
          <path d={DOTS} className="al-map__land" />
          <g className="al-map__arcs">
            {list
              .filter((h) => h.hub !== "Dehradun")
              .map((h, i) => {
                const x = r1(lonX(h.lon));
                const y = r1(latY(h.lat));
                const dist = Math.hypot(x - origin.x, y - origin.y);
                const cx = r1((x + origin.x) / 2);
                const cy = r1((y + origin.y) / 2 - Math.max(18, dist * 0.32));
                return <path key={h.hub} d={`M${origin.x} ${origin.y}Q${cx} ${cy} ${x} ${y}`} pathLength={1} style={{ transitionDelay: `${(0.25 + i * 0.09).toFixed(2)}s` }} />;
              })}
          </g>
          <g className="al-map__pins">
            {list.map((h, i) => {
              const x = r1(lonX(h.lon));
              const y = r1(latY(h.lat));
              const r = r1(2.6 + Math.sqrt(h.count) * 1.6);
              const side = LABEL_SIDE[h.hub] ?? "r";
              return (
                <g key={h.hub} className="al-map__pin" style={{ transitionDelay: `${(0.6 + i * 0.09).toFixed(2)}s` }}>
                  <title>{`${h.hub}: ${h.count} alumni`}</title>
                  <circle cx={x} cy={y} r={r1(r * 3.4)} fill="url(#al-pin-glow)" className="al-map__pulse" />
                  <circle cx={x} cy={y} r={r} className="al-map__dot" />
                  {side !== "none" && (
                    <text x={side === "l" ? x - r - 5 : x + r + 5} y={y + 3.5} textAnchor={side === "l" ? "end" : "start"} className="al-map__label">
                      {h.hub} <tspan className="al-map__count">{h.count}</tspan>
                    </text>
                  )}
                </g>
              );
            })}
            <g className="al-map__home">
              <circle cx={origin.x} cy={origin.y} r="5.5" />
              <circle cx={origin.x} cy={origin.y} r="11" className="al-map__home-ring" />
              <text x={origin.x + 14} y={origin.y - 10} className="al-map__label al-map__label--home">
                Dehradun
              </text>
            </g>
          </g>
        </svg>

        <div className="al-map__side">
          <dl className="al-map__stats">
            <div>
              <dt>Cities</dt>
              <dd>
                <CountUp value={list.length} />
              </dd>
            </div>
            <div>
              <dt>Countries</dt>
              <dd>
                <CountUp value={countries} />
              </dd>
            </div>
            <div>
              <dt>Abroad</dt>
              <dd>
                <CountUp value={abroad.reduce((s, h) => s + h.count, 0)} />
              </dd>
            </div>
          </dl>
          <ol className="al-map__list">
            {list.map((h) => (
              <li key={h.hub}>
                <span>{h.hub}</span>
                <span className="al-map__bar" style={{ width: `${Math.round((h.count / list[0].count) * 100)}%` }} aria-hidden />
                <b>{h.count}</b>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </InView>
  );
}
