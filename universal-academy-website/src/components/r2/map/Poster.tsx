"use client";

import { useMemo, type CSSProperties } from "react";
import { SCHOOL_POINT, localities, localityById, type BusRoute } from "@/content/r2/transport";
import { brandV2 } from "@/content/brand";
import { boundsOf, buildTrack, type LngLat } from "../routeGeo";
import { ATTRIBUTION_TEXT } from "./style";
import { POSTER_FILES, ROUTES_CAM, project } from "./cams";

type Props = {
  route: BusRoute;
  routeIdx: number;
  colors: string[];
  focusStop: string | null;
  view: "route" | "all";
  size: { w: number; h: number };
  reduced: boolean;
  /** True once the live map is up: the picture fades out. */
  hidden: boolean;
  compact?: boolean;
  onPickStop: (id: string) => void;
  label: string;
};

const { w: PW, h: PH } = ROUTES_CAM;

/**
 * The still map: a picture rendered from the same style at build time, with the routes drawn in pale ink, and an SVG
 * on top (same projection) that highlights the chosen route, the stops and the school. It is what shows before the
 * live map loads, and all the time on devices that cannot or should not run WebGL.
 */
export default function Poster({ route, routeIdx, colors, focusStop, view, size, reduced, hidden, onPickStop, label }: Props) {
  const track = useMemo(() => buildTrack(route), [route]);
  const pts = useMemo(() => track.coords.map((c) => project(ROUTES_CAM, c)), [track]);
  const d = useMemo(() => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(""), [pts]);
  const col = colors[routeIdx] ?? route.color;

  // camera: fit the route (or the whole network) inside the box, never showing empty edges
  const cam = useMemo(() => {
    const { w: cw, h: ch } = size;
    if (!cw || !ch) return { s: 0.8, tx: 0, ty: 0, ready: false };
    const pool: LngLat[] = view === "all" ? [...localities.map((l) => [l.lng, l.lat] as LngLat), [SCHOOL_POINT.lng, SCHOOL_POINT.lat]] : (track.coords as LngLat[]);
    const [lo, hi] = boundsOf(pool);
    const a = project(ROUTES_CAM, [lo[0], hi[1]]);
    const b = project(ROUTES_CAM, [hi[0], lo[1]]);
    const padX = Math.max(30, cw * 0.08);
    const padTop = 70;
    const padBottom = Math.max(70, ch * 0.16);
    const bw = Math.max(40, b.x - a.x);
    const bh = Math.max(40, b.y - a.y);
    const cover = Math.max(cw / PW, ch / PH);
    const s = Math.max(cover, Math.min(1.7, (cw - padX * 2) / bw, (ch - padTop - padBottom) / bh));
    let tx = cw / 2 - ((a.x + b.x) / 2) * s;
    let ty = padTop + (ch - padTop - padBottom) / 2 - ((a.y + b.y) / 2) * s;
    tx = Math.min(0, Math.max(cw - PW * s, tx));
    ty = Math.min(0, Math.max(ch - PH * s, ty));
    return { s, tx, ty, ready: true };
  }, [size, view, track]);

  const inv = 1 / cam.s;
  const stops = route.stops.slice(0, -1).map((st, i) => ({ st, i, l: localityById(st.locality)!, p: project(ROUTES_CAM, [localityById(st.locality)!.lng, localityById(st.locality)!.lat]) }));
  const school = project(ROUTES_CAM, [SCHOOL_POINT.lng, SCHOOL_POINT.lat]);
  const first = pts[0];

  const style: CSSProperties = { transform: `translate(${cam.tx.toFixed(1)}px, ${cam.ty.toFixed(1)}px) scale(${cam.s.toFixed(4)})`, transition: reduced || !cam.ready ? "none" : undefined };

  return (
    <div className="rfx-poster" data-hidden={hidden ? "" : undefined} data-ready={cam.ready ? "" : undefined} aria-hidden={hidden ? true : undefined}>
      <div className="rfx-poster-in" style={style}>
        {(["dl", "el", "dd", "ed"] as const).map((k) => {
          const skin = k[0] as "d" | "e";
          const tone = k[1] === "l" ? "light" : "dark";
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} className={`rfx-pimg rfx-pimg--${k}`} src={POSTER_FILES[skin][tone]} width={PW} height={PH} alt="" decoding="async" loading="lazy" draggable={false} />
          );
        })}
        <svg className="rfx-poster-svg" viewBox={`0 0 ${PW} ${PH}`} width={PW} height={PH} role="img" aria-label={label}>
          <path d={d} className="rfx-p-glow" style={{ stroke: col }} vectorEffect="non-scaling-stroke" />
          <path d={d} className="rfx-p-case" vectorEffect="non-scaling-stroke" />
          <path d={d} className="rfx-p-line" style={{ stroke: col }} vectorEffect="non-scaling-stroke" />
          {stops.map(({ st, i, l, p }) => {
            const focus = st.locality === focusStop;
            const right = p.x < PW * 0.7;
            return (
              <g key={st.locality} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${inv.toFixed(4)})`} className="rfx-p-stop" data-focus={focus ? "" : undefined} onClick={() => onPickStop(st.locality)}>
                <text x={right ? 14 : -14} y={4} textAnchor={right ? "start" : "end"} className="rfx-p-name">{l.name}</text>
                <path d="M0 0C-3 -8 -10 -12 -10 -20a10 10 0 1 1 20 0C10 -12 3 -8 0 0z" className="rfx-p-pin" style={{ fill: focus ? "var(--a2)" : col }} />
                <text y={-16.5} textAnchor="middle" className="rfx-p-n">{focus ? "★" : i + 1}</text>
              </g>
            );
          })}
          <g transform={`translate(${school.x.toFixed(1)} ${school.y.toFixed(1)}) scale(${inv.toFixed(4)})`}>
            <rect x={-18} y={-50} width={36} height={40} rx={10} className="rfx-p-school" />
            <image href={brandV2.logo.mark} x={-10} y={-45} width={20} height={30} />
            <path d="M-6 -10 0 -2 6 -10z" className="rfx-p-schoolpt" />
            <text y={14} textAnchor="middle" className="rfx-p-school-name">{SCHOOL_POINT.label}</text>
          </g>
          <g transform={`translate(${first.x.toFixed(1)} ${first.y.toFixed(1)}) scale(${inv.toFixed(4)})`} className="rfx-p-bus">
            <rect x={-7} y={-14} width={14} height={28} rx={4} />
            <rect x={-5} y={-12} width={10} height={5} rx={1.5} className="rfx-p-glass" />
          </g>
        </svg>
      </div>
      <p className="rfx-attrib">{ATTRIBUTION_TEXT}</p>
    </div>
  );
}
