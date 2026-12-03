"use client";

import { Caveat } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { SCHOOL_POINT } from "@/content/r2/transport";
import { brandV2 } from "@/content/brand";
import { SCHOOL_CAM, project } from "./map/cams";
import "./schoolmap.css";

const hand = Caveat({ subsets: ["latin"], weight: ["600", "700"], display: "swap", preload: false });

const W = SCHOOL_CAM.w;
const H = SCHOOL_CAM.h;
const at = (lng: number, lat: number) => project(SCHOOL_CAM, [lng, lat]);

/**
 * An illustrated map of the school's neighbourhood. The picture is made once from the same OpenStreetMap data and
 * map style as the bus finder (then hand-drawn in feel: paper, ink roads, watercolour parks and water). Pin, names
 * and compass are SVG on top, so the text stays sharp. No JavaScript map and no network call.
 *
 * variant "footer": about 460 x 260 on desktop, full width x 200 on phones. variant "card": a larger card, 3:2 to 16:10.
 */
export default function SchoolMap({ variant = "footer", className }: { variant?: "footer" | "card"; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const school = at(SCHOOL_POINT.lng, SCHOOL_POINT.lat);
  // the locality, west of the school, and the Suswa River (OpenStreetMap: Saswa Nadi), which runs past it to the north
  const area = at(78.01462, 30.24221);
  const river = at(78.0277, 30.2446);

  return (
    <div ref={ref} className={`r2sm r2sm--${variant}${seen ? " is-seen" : ""}${className ? ` ${className}` : ""}`} role="img" aria-label={`Illustrated map: ${SCHOOL_POINT.label} at Mothrowala, Dehradun, beside the Suswa River, with ISBT to the north-west.`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="r2sm-img r2sm-img--d" src="/media/r2/school-map-d.webp" width={W * 2} height={H * 2} alt="" loading="lazy" decoding="async" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="r2sm-img r2sm-img--e" src="/media/r2/school-map-e.webp" width={W * 2} height={H * 2} alt="" loading="lazy" decoding="async" />
      <svg className={`r2sm-svg ${hand.className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g className="r2sm-lab">
          <text x={area.x} y={area.y} className="r2sm-big">Mothrowala</text>
          <text x={river.x} y={river.y} className="r2sm-road" transform={`rotate(-88 ${river.x} ${river.y})`}>Suswa River</text>
        </g>
        <g className="r2sm-isbt" transform={`translate(${W * 0.16} ${H * 0.2})`}>
          <path d="M70 62 C 40 42 18 30 -6 22" className="r2sm-arrow" />
          <path d="M-6 22 l22 -2 M-6 22 l8 20" className="r2sm-arrow" />
          <text x={52} y={96} className="r2sm-mid">to ISBT</text>
        </g>
        <g className="r2sm-compass" transform={`translate(${W - 120} 175)`}>
          <circle r="44" className="r2sm-ring" />
          <path d="M0 -62 L9 0 L0 12 L-9 0z" className="r2sm-n" />
          <path d="M0 62 L7 4 L0 -6 L-7 4z" className="r2sm-s" />
          <path d="M-62 0 L0 -7 L6 0 L0 7z M62 0 L0 7 L-6 0 L0 -7z" className="r2sm-s" />
          <text y="-72" textAnchor="middle" className="r2sm-big">N</text>
        </g>
        <g className="r2sm-school" transform={`translate(${school.x} ${school.y})`}>
          <ellipse cx="0" cy="4" rx="46" ry="12" className="r2sm-shadow" />
          <g className="r2sm-bldg">
            <rect x="-42" y="-34" width="84" height="38" className="r2sm-wall" />
            <rect x="-14" y="-52" width="28" height="56" className="r2sm-wall" />
            <path d="M-50 -34 L0 -62 L50 -34z" className="r2sm-roof" />
            <rect x="-6" y="-14" width="12" height="18" className="r2sm-door" />
            <rect x="-34" y="-24" width="10" height="12" className="r2sm-win" />
            <rect x="24" y="-24" width="10" height="12" className="r2sm-win" />
          </g>
          <g className="r2sm-pin">
            <path d="M0 -40 C-30 -78 -44 -92 -44 -122 a44 44 0 1 1 88 0 C44 -92 30 -78 0 -40z" className="r2sm-pinbody" />
            <circle cy="-122" r="30" className="r2sm-pinface" />
            <image href={brandV2.logo.mark} x="-14" y="-140" width="28" height="36" />
          </g>
          <text y="46" textAnchor="middle" className="r2sm-school-name">{SCHOOL_POINT.label}</text>
        </g>
      </svg>
    </div>
  );
}
