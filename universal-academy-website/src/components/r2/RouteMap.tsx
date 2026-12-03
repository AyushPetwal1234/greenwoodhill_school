"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Map as GlMap, Marker, GeoJSONSource, LngLatBoundsLike } from "maplibre-gl";
import { SCHOOL_POINT, localities, localityById, routes, type BusRoute } from "@/content/r2/transport";
import { brandV2 } from "@/content/brand";
import { along, boundsOf, buildTrack, shortestAngle, smoothBearing, type LngLat } from "./routeGeo";
import { canRunLiveMap, loadMaplibre, type MapLibreModule } from "./map/loadMaplibre";
import { makePalette, mix, parseColor, SKINS, type Palette, type Skin } from "./map/palette";
import { ATTRIBUTION, buildStyle } from "./map/style";
import Poster from "./map/Poster";

const TRAVEL_SECONDS = 13;
const DWELL = 0.8;

export type GotoReq = { n: number; si: number } | null;

type Props = {
  route: BusRoute;
  routeIdx: number;
  colors: string[];
  focusStop: string | null;
  paused: boolean;
  reduced: boolean;
  inView: boolean;
  view: "route" | "all";
  compact?: boolean;
  goto: GotoReq;
  onPickStop: (id: string) => void;
  onActiveStop: (i: number) => void;
  onNearStop: (i: number) => void;
  /** Called when the live map is up (true) or when we stay on the picture (false). */
  onLive?: (live: boolean) => void;
  children?: ReactNode;
  label: string;
};

type Frame = { t0: number; t1: number; f0: number; f1: number; stop: number };
type Built = { list: Frame[]; total: number; stopF: number[]; stopT: number[]; names: string[]; routeId: string };

/** Resolve a CSS colour (including var() chains) to rgb() by letting the browser paint it on a probe. */
function resolveColor(host: HTMLElement, value: string): string | null {
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;color:" + value;
  host.appendChild(probe);
  const c = getComputedStyle(probe).color;
  host.removeChild(probe);
  const p = parseColor(c);
  return p && !/rgba\([^)]*,\s*0\)$/.test(c) ? c : null;
}

function readSkin(host: HTMLElement): Skin {
  const g = (name: string, fb: string) => resolveColor(host, `var(${name}, ${fb})`) ?? fb;
  const d = SKINS["d-light"];
  return { bg: g("--b", d.bg), surface: g("--s", d.surface), ink: g("--i", d.ink), muted: g("--m", d.muted), line: g("--l", d.line), accent: g("--a", d.accent), accent2: g("--a2", d.accent2) };
}

const PAD_TOP = 64;

/** Frames of a moving dash: the pattern (3 on, 4 off) slides forward one fourteenth at a time. */
const DASH_FRAMES: number[][] = (() => {
  const out: number[][] = [];
  const dash = 3;
  const gap = 4;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const o = (i / n) * (dash + gap);
    out.push(o <= dash ? [dash - o, gap, o] : [0, o - dash, dash, gap - (o - dash)]);
  }
  return out;
})();

export default function RouteMap({ route, routeIdx, colors, focusStop, paused, reduced, inView, view, compact, goto, onPickStop, onActiveStop, onNearStop, onLive, children, label }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const track = useMemo(() => buildTrack(route), [route]);
  const tracks = useMemo(() => routes.map((r) => buildTrack(r)), []);

  /* latest props for long-lived handlers */
  const P = useRef({ route, routeIdx, colors, focusStop, paused, reduced, inView, view, compact, track, onPickStop, onActiveStop, onNearStop });
  useEffect(() => {
    P.current = { route, routeIdx, colors, focusStop, paused, reduced, inView, view, compact, track, onPickStop, onActiveStop, onNearStop };
  });

  const S = useRef<{
    ml: MapLibreModule | null;
    map: GlMap | null;
    pal: Palette | null;
    pins: HTMLElement[];
    pinMarkers: Marker[];
    school: Marker | null;
    bus: Marker | null;
    busEl: HTMLElement | null;
    busSvg: HTMLElement | null;
    busTag: HTMLElement | null;
    loaded: boolean;
    userMoved: boolean;
    flowT: number;
  }>({ ml: null, map: null, pal: null, pins: [], pinMarkers: [], school: null, bus: null, busEl: null, busSvg: null, busTag: null, loaded: false, userMoved: false, flowT: 0 });

  /* ---------- decide whether to go live: near the viewport, WebGL, not saving data ---------- */
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "500px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ---------- the bus timeline ---------- */
  const built = useRef<Built>({ list: [], total: 1, stopF: [], stopT: [], names: [], routeId: "" });
  const tRef = useRef(0);
  const curD = useRef(0);
  const curBearing = useRef<number | null>(null);
  const lastStop = useRef(-1);
  const nearRef = useRef(-2);
  const labelRef = useRef("");
  const gotoRef = useRef<{ from: number; to: number; t: number; dur: number; si: number } | null>(null);
  const holdRef = useRef(0);

  const drawBus = useCallback((d: number, st: { stop: number; moving: boolean; label: string; dir: 1 | -1 }, snap = false) => {
    const s = S.current;
    const tk = P.current.track;
    if (!s.bus || !s.busSvg || !s.map) return;
    curD.current = d;
    const a = along(tk, d);
    s.bus.setLngLat(a.pos);
    let target = smoothBearing(tk, d);
    if (st.dir < 0) target = (target + 180) % 360;
    const prev = curBearing.current;
    // parked buses keep the heading they arrived with (the line has small spurs where a stop meets the road)
    const b = prev === null || snap ? target : st.moving ? prev + shortestAngle(prev, target) * 0.18 : prev;
    curBearing.current = b;
    s.busSvg.style.transform = `rotate(${b.toFixed(1)}deg)`;
    s.busEl?.setAttribute("data-moving", st.moving ? "1" : "0");
    if (s.busTag && labelRef.current !== st.label) {
      labelRef.current = st.label;
      s.busTag.textContent = st.label;
    }
    if (st.stop !== lastStop.current) {
      lastStop.current = st.stop;
      P.current.onActiveStop(st.stop);
    }
    const n = st.moving ? -1 : st.stop;
    if (n !== nearRef.current) {
      nearRef.current = n;
      P.current.onNearStop(n);
      s.pins.forEach((p, i) => (i === n ? p.setAttribute("data-active", "") : p.removeAttribute("data-active")));
    }
  }, []);

  const placeTime = useCallback(
    (time: number) => {
      const { list, total, names } = built.current;
      if (!list.length) return;
      const tk = P.current.track;
      const t = time % total;
      const fr = list.find((f) => t >= f.t0 && t < f.t1) ?? list[list.length - 1];
      const k = fr.t1 > fr.t0 ? (t - fr.t0) / (fr.t1 - fr.t0) : 1;
      const e = k * k * (3 - 2 * k);
      const f = fr.f0 + (fr.f1 - fr.f0) * e;
      const dwell = fr.f0 === fr.f1;
      const last = names.length - 1;
      const lab = dwell ? (fr.stop === last ? "Arrived at school" : `At ${names[fr.stop]}`) : `Next · ${fr.stop + 1 === last ? "School gate" : names[fr.stop + 1]}`;
      drawBus(f * tk.len, { stop: fr.stop, moving: !dwell, label: lab, dir: 1 });
    },
    [drawBus],
  );

  const parkAt = useCallback(
    (si: number) => {
      const b = built.current;
      if (!b.list.length || si < 0 || si >= b.stopF.length) return;
      tRef.current = b.stopT[si] + 0.05;
      holdRef.current = 0;
      gotoRef.current = null;
      const tk = P.current.track;
      const last = b.names.length - 1;
      drawBus(b.stopF[si] * tk.len, { stop: si, moving: false, label: si === last ? "Arrived at school" : `At ${b.names[si]}`, dir: 1 }, true);
    },
    [drawBus],
  );

  /* ---------- build the timeline when the route changes ---------- */
  useEffect(() => {
    const names = route.stops.map((s) => localityById(s.locality)!.name);
    const stopF = track.stopD.map((d) => d / track.len);
    const list: Frame[] = [];
    const stopT: number[] = [];
    let t = 0;
    const totalMin = route.totalMinutes || 1;
    for (let i = 0; i < route.stops.length; i++) {
      const dwell = i === route.stops.length - 1 ? 1.8 : i === 0 ? 1 : DWELL;
      stopT.push(t);
      list.push({ t0: t, t1: t + dwell, f0: stopF[i], f1: stopF[i], stop: i });
      t += dwell;
      if (i < route.stops.length - 1) {
        const dur = Math.max(1.1, ((route.stops[i + 1].minFromFirst - route.stops[i].minFromFirst) / totalMin) * TRAVEL_SECONDS);
        list.push({ t0: t, t1: t + dur, f0: stopF[i], f1: stopF[i + 1], stop: i });
        t += dur;
      }
    }
    built.current = { list, total: t, stopF, stopT, names, routeId: route.id };
    tRef.current = 0;
    lastStop.current = -1;
    nearRef.current = -2;
    labelRef.current = "";
    gotoRef.current = null;
    holdRef.current = 0;
    curBearing.current = null;
    if (S.current.loaded) parkAt(0);
  }, [route, track, parkAt]);

  /* ---------- fit the camera ---------- */
  const fit = useCallback((animate: boolean) => {
    const s = S.current;
    if (!s.map) return;
    const p = P.current;
    const pts: LngLat[] = p.view === "all" ? [...localities.map((l) => [l.lng, l.lat] as LngLat), [SCHOOL_POINT.lng, SCHOOL_POINT.lat]] : (p.track.coords as LngLat[]);
    const box = boundsOf(pts);
    const cw = hostRef.current?.clientWidth ?? 600;
    const side = Math.max(44, Math.min(130, cw * 0.13));
    const bottom = cw < 520 ? 132 : 104;
    s.map.fitBounds(box as LngLatBoundsLike, { padding: { top: PAD_TOP + 14, bottom, left: side, right: side }, maxZoom: 15.2, duration: animate && !p.reduced ? 1300 : 0, essential: false });
    s.userMoved = false;
  }, []);

  /* ---------- markers ---------- */
  const rebuildMarkers = useCallback(() => {
    const s = S.current;
    const ml = s.ml;
    if (!ml || !s.map) return;
    const p = P.current;
    s.pinMarkers.forEach((m) => m.remove());
    s.pinMarkers = [];
    s.pins = [];
    const col = p.colors[p.routeIdx];
    const n = p.route.stops.length - 1;
    p.route.stops.slice(0, -1).forEach((st, i) => {
      const l = localityById(st.locality)!;
      const el = document.createElement("div");
      el.className = "rfx-mk";
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rfx-pin";
      b.style.setProperty("--c", col);
      b.style.setProperty("--d", `${Math.round((i / Math.max(1, n - 1)) * 850) + 250}ms`);
      b.setAttribute("aria-label", `${l.name}, stop ${i + 1} of ${n} on ${p.route.name.split(" · ")[0]}`);
      b.innerHTML = `<span class="rfx-pin-body"><b>${i + 1}</b><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 14V2m0 1h8l-2 2.6L12 8H4" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg></span><span class="rfx-pin-tag">Your stop</span>`;
      if (st.locality === p.focusStop) b.setAttribute("data-focus", "");
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        P.current.onPickStop(st.locality);
      });
      el.appendChild(b);
      const mk = new ml.Marker({ element: el, anchor: "bottom" }).setLngLat([l.lng, l.lat]).addTo(s.map!);
      s.pinMarkers.push(mk);
      s.pins.push(b);
    });
  }, []);

  /* ---------- create the live map ---------- */
  const goLive = near && canRunLiveMap();
  useEffect(() => {
    if (!goLive) return;
    let cancelled = false;
    let map: GlMap | null = null;
    let ro: ResizeObserver | null = null;
    (async () => {
      let ml: MapLibreModule;
      try {
        ml = await loadMaplibre();
      } catch {
        return;
      }
      const host = hostRef.current;
      const gl = glRef.current;
      if (cancelled || !host || !gl) return;
      const s = S.current;
      s.ml = ml;
      const pal = makePalette(readSkin(host));
      s.pal = pal;
      const p = P.current;
      try {
        map = new ml.Map({
          container: gl,
          style: buildStyle(pal),
          bounds: boundsOf(p.track.coords as LngLat[]) as LngLatBoundsLike,
          fitBoundsOptions: { padding: { top: PAD_TOP + 14, bottom: window.innerWidth < 560 ? 132 : 104, left: 56, right: 56 }, maxZoom: 15.2 },
          minZoom: 9.5,
          maxZoom: 17.5,
          maxBounds: [[77.86, 30.14], [78.2, 30.42]],
          cooperativeGestures: true,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          attributionControl: false,
          fadeDuration: 120,
          locale: {
            "CooperativeGesturesHandler.WindowsHelpText": "Use Ctrl + scroll to zoom the map",
            "CooperativeGesturesHandler.MacHelpText": "Use ⌘ + scroll to zoom the map",
            "CooperativeGesturesHandler.MobileHelpText": "Use two fingers to move the map",
          },
        });
      } catch {
        return;
      }
      s.map = map;
      map.touchZoomRotate.disableRotation();
      map.keyboard.disableRotation();
      map.addControl(new ml.NavigationControl({ showCompass: false, visualizePitch: false }), "top-right");
      map.addControl(new ml.AttributionControl({ compact: false, customAttribution: ATTRIBUTION }), "bottom-right");
      map.on("dragstart", () => (s.userMoved = true));
      map.on("zoomstart", (e: { originalEvent?: unknown }) => {
        if (e.originalEvent) s.userMoved = true;
      });
      let failed = false;
      map.on("error", () => {
        if (!s.loaded) failed = true;
      });
      ro = new ResizeObserver(() => map?.resize());
      ro.observe(host);

      map.on("load", () => {
        if (cancelled || !map) return;
        s.loaded = true;
        const allLines = {
          type: "FeatureCollection" as const,
          features: routes.map((r, i) => ({ type: "Feature" as const, properties: { id: r.id, color: P.current.colors[i], dim: mix(P.current.colors[i], pal.land, 0.55) }, geometry: { type: "LineString" as const, coordinates: tracks[i].coords } })),
        };
        map.addSource("routes", { type: "geojson", data: allLines });
        map.addSource("sel", { type: "geojson", data: emptyLine() });
        map.addSource("places", { type: "geojson", data: placesData(P.current.route) });
        map.addSource("stops", { type: "geojson", data: stopsData(P.current.route) });
        const w = (a: number, b: number) => ["interpolate", ["linear"], ["zoom"], 10, a, 15, b] as never;
        map.addLayer({ id: "r-dim", type: "line", source: "routes", filter: ["!=", ["get", "id"], P.current.route.id], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "dim"], "line-opacity": 0.9, "line-width": w(1.6, 3.2) } });
        map.addLayer({ id: "r-glow", type: "line", source: "sel", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-opacity": 0.26, "line-width": w(9, 24), "line-blur": 6 } });
        map.addLayer({ id: "r-case", type: "line", source: "sel", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": pal.halo, "line-opacity": 0.95, "line-width": w(5.2, 10) } });
        map.addLayer({ id: "r-main", type: "line", source: "sel", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": w(3.2, 6.4) } });
        map.addLayer({ id: "r-flow", type: "line", source: "sel", layout: { "line-cap": "butt", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-opacity": 0.85, "line-width": w(1.3, 2.4), "line-dasharray": [0, 4, 3] } });
        const tfont = { "text-font": ["Noto Sans Regular"], "text-size": 11.5, "text-optional": true, "text-variable-anchor": ["left", "right", "top", "bottom"], "text-radial-offset": 0.7, "text-justify": "auto" } as const;
        map.addLayer({
          id: "places-dot", type: "circle", source: "places", paint: { "circle-radius": 3.4, "circle-color": pal.roadTrunkCase, "circle-stroke-color": pal.halo, "circle-stroke-width": 1.5 },
        });
        map.addLayer({
          id: "places-label", type: "symbol", source: "places",
          layout: { ...tfont, "text-field": ["get", "name"], "text-anchor": "left" } as never,
          paint: { "text-color": pal.labelSoft, "text-halo-color": pal.halo, "text-halo-width": 1.6 },
        });
        const stopLabel = (id: string, half: "w" | "e", anchors: string[]) =>
          map!.addLayer({
            id, type: "symbol", source: "stops", filter: ["==", ["get", "half"], half],
            layout: { "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"], "text-size": 12.5, "text-optional": true, "text-variable-anchor": anchors, "text-radial-offset": 1.15, "text-justify": "auto", "symbol-sort-key": ["get", "rank"], "text-padding": 4 } as never,
            paint: { "text-color": pal.ink, "text-halo-color": pal.halo, "text-halo-width": 2.2 },
          });
        stopLabel("stops-label-w", "w", ["left", "right", "top", "bottom"]);
        stopLabel("stops-label-e", "e", ["right", "left", "top", "bottom"]);
        applyRoute(true);
        // school
        const sEl = document.createElement("div");
        sEl.className = "rfx-mk";
        sEl.innerHTML = `<div class="rfx-school"><span class="rfx-school-badge"><img src="${brandV2.logo.mark}" alt="" width="22" height="24" /></span><span class="rfx-school-name">${SCHOOL_POINT.label}</span></div>`;
        s.school = new ml.Marker({ element: sEl, anchor: "bottom", offset: [0, 4] }).setLngLat([SCHOOL_POINT.lng, SCHOOL_POINT.lat]).addTo(map);
        // bus
        const bEl = document.createElement("div");
        bEl.className = "rfx-busmk";
        bEl.setAttribute("aria-hidden", "true");
        bEl.innerHTML = `<span class="rfx-bus-tag"></span><span class="rfx-bus"><svg class="rfx-bus-svg" viewBox="0 0 24 48" width="24" height="48"><ellipse cx="12" cy="25" rx="11.5" ry="22.5" fill="#000" opacity=".16"/><rect x="3.5" y="2" width="17" height="42" rx="5" fill="#f4b81d" stroke="#b9820d" stroke-width="1"/><rect x="5.2" y="4.4" width="13.6" height="7" rx="2.4" fill="#27414f"/><path d="M6 6.4h12" stroke="#fff" stroke-opacity=".35" stroke-width="1"/><rect x="6" y="14" width="12" height="25" rx="2" fill="#ffd45e" stroke="#b9820d" stroke-opacity=".5" stroke-width=".8"/><path d="M6 20h12M6 26h12M6 32h12" stroke="#b9820d" stroke-opacity=".45" stroke-width=".8"/><rect x="7.6" y="40.2" width="8.8" height="2" rx="1" fill="#27414f"/><rect x="1.2" y="8.5" width="2.6" height="3.6" rx="1.2" fill="#2a2a2a"/><rect x="20.2" y="8.5" width="2.6" height="3.6" rx="1.2" fill="#2a2a2a"/><rect x="5" y="2.6" width="3" height="1.6" rx=".8" fill="#fff6c9"/><rect x="16" y="2.6" width="3" height="1.6" rx=".8" fill="#fff6c9"/><rect x="5" y="42.2" width="3" height="1.4" rx=".7" fill="#e5484d"/><rect x="16" y="42.2" width="3" height="1.4" rx=".7" fill="#e5484d"/></svg></span>`;
        s.busEl = bEl;
        s.busSvg = bEl.querySelector(".rfx-bus-svg");
        s.busTag = bEl.querySelector(".rfx-bus-tag");
        s.bus = new ml.Marker({ element: bEl, anchor: "center", pitchAlignment: "map", rotationAlignment: "map" }).setLngLat(tracks[0].coords[0]).addTo(map);
        const setScale = () => bEl.style.setProperty("--bs", String(Math.max(0.55, Math.min(1.5, 0.6 + (map!.getZoom() - 11) * 0.13))));
        setScale();
        map.on("zoom", setScale);
        parkAt(0);
        map.once("idle", () => {
          if (!failed) {
            setReady(true);
            onLive?.(true);
          }
        });
      });
      setLive(true);
    })();
    return () => {
      cancelled = true;
      ro?.disconnect();
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const s = S.current;
      s.pinMarkers.forEach((m) => m.remove());
      s.pinMarkers = [];
      s.pins = [];
      s.school?.remove();
      s.bus?.remove();
      s.school = null;
      s.bus = null;
      s.loaded = false;
      map?.remove();
      s.map = null;
      setLive(false);
      setReady(false);
    };
    // The map is made once when it nears the viewport; later changes arrive through the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goLive]);

  function emptyLine() {
    return { type: "FeatureCollection" as const, features: [] as never[] };
  }
  function placesData(r: BusRoute) {
    const on = new Set(r.stops.map((s) => s.locality));
    return { type: "FeatureCollection" as const, features: localities.filter((l) => !on.has(l.id)).map((l) => ({ type: "Feature" as const, properties: { name: l.name }, geometry: { type: "Point" as const, coordinates: [l.lng, l.lat] } })) };
  }
  function stopsData(r: BusRoute) {
    const lngs = r.stops.map((s) => localityById(s.locality)!.lng);
    const mid = (Math.min(...lngs) + Math.max(...lngs)) / 2;
    return {
      type: "FeatureCollection" as const,
      features: r.stops.slice(0, -1).map((s, i) => {
        const l = localityById(s.locality)!;
        return { type: "Feature" as const, properties: { name: l.name, half: l.lng > mid ? "e" : "w", rank: s.locality === P.current.focusStop ? 0 : i + 1 }, geometry: { type: "Point" as const, coordinates: [l.lng, l.lat] } };
      }),
    };
  }

  /* ---------- apply the selected route to the map (draw-in, markers, camera) ---------- */
  const drawRaf = useRef(0);
  function applyRoute(first: boolean) {
    const s = S.current;
    const map = s.map;
    if (!map || !s.loaded) return;
    const p = P.current;
    const col = p.colors[p.routeIdx];
    map.setFilter("r-dim", ["!=", ["get", "id"], p.route.id]);
    (map.getSource("places") as GeoJSONSource).setData(placesData(p.route));
    (map.getSource("stops") as GeoJSONSource).setData(stopsData(p.route));
    const src = map.getSource("sel") as GeoJSONSource;
    cancelAnimationFrame(drawRaf.current);
    const coords = p.track.coords;
    const full = { type: "FeatureCollection" as const, features: [{ type: "Feature" as const, properties: { color: col }, geometry: { type: "LineString" as const, coordinates: coords } }] };
    if (p.reduced || first) {
      src.setData(full);
    } else {
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / 1000);
        const e = 1 - Math.pow(1 - k, 3);
        const d = e * p.track.len;
        const idx = Math.max(2, p.track.cum.findIndex((c) => c >= d));
        const part = k >= 1 ? coords : [...coords.slice(0, idx), along(p.track, d).pos];
        src.setData({ ...full, features: [{ ...full.features[0], geometry: { type: "LineString", coordinates: part } }] });
        if (k < 1) drawRaf.current = requestAnimationFrame(step);
      };
      drawRaf.current = requestAnimationFrame(step);
    }
    rebuildMarkers();
    fit(!first);
    if (s.busEl) s.busEl.style.setProperty("--bc", col);
    if (s.loaded) parkAt(0);
  }

  useEffect(() => {
    if (S.current.loaded) applyRoute(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.id]);

  /* camera mode (route / whole network) */
  const firstView = useRef(true);
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    if (S.current.loaded) fit(true);
  }, [view, fit]);

  /* keep the box sized right and re-fit if the visitor has not moved the map */
  useEffect(() => {
    const s = S.current;
    if (s.loaded && !s.userMoved) fit(false);
  }, [size.w, size.h, fit]);

  /* the stop the visitor picked: fly there and mark it */
  useEffect(() => {
    const s = S.current;
    s.pins.forEach((b, i) => {
      const id = route.stops[i]?.locality;
      if (id === focusStop) {
        if (!b.hasAttribute("data-focus")) {
          b.setAttribute("data-focus", "");
          b.classList.remove("rfx-drop");
          void b.offsetWidth;
          b.classList.add("rfx-drop");
        }
      } else b.removeAttribute("data-focus");
    });
    if (s.loaded && s.map) {
      const src = s.map.getSource("stops") as GeoJSONSource | undefined;
      src?.setData(stopsData(route));
      if (focusStop) {
        const l = localityById(focusStop);
        if (l) {
          const z = Math.max(s.map.getZoom(), 14.2);
          s.map.flyTo({ center: [l.lng, l.lat], zoom: Math.min(z, 15.6), duration: reduced ? 0 : 1300, essential: false, padding: { top: 70, bottom: 70, left: 20, right: 20 } });
          s.userMoved = true;
        }
      } else if (!firstFocus.current) {
        // the search was cleared: go back to the route
        fit(true);
      }
    }
    firstFocus.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusStop]);
  const firstFocus = useRef(true);

  /* go to a stop with the bus */
  useEffect(() => {
    if (!goto) return;
    const b = built.current;
    if (!b.list.length || goto.si < 0) return;
    if (!S.current.loaded) return;
    if (reduced || paused) {
      parkAt(goto.si);
      return;
    }
    const from = tRef.current < 0 ? 0 : curD.current / P.current.track.len;
    const to = b.stopF[goto.si];
    gotoRef.current = { from, to, t: 0, dur: 0.9 + Math.abs(to - from) * 3.2, si: goto.si };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goto]);

  /* ---------- the animation loop: bus and the flowing dash ---------- */
  useEffect(() => {
    if (!ready || reduced || !inView) return;
    let raf = 0;
    let prev = performance.now();
    let lastFlow = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      const s = S.current;
      if (!paused) {
        const gt = gotoRef.current;
        if (gt) {
          gt.t += dt;
          const k = Math.min(1, gt.t / gt.dur);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const names = built.current.names;
          const lab = k < 1 ? `Heading to ${names[gt.si]}` : `Your stop · ${names[gt.si]}`;
          drawBus((gt.from + (gt.to - gt.from) * e) * P.current.track.len, { stop: gt.si, moving: k < 1, label: lab, dir: gt.to >= gt.from ? 1 : -1 });
          if (k >= 1) {
            tRef.current = built.current.stopT[gt.si] + 0.05;
            holdRef.current = 3.2;
            gotoRef.current = null;
          }
        } else if (holdRef.current > 0) {
          holdRef.current -= dt;
          placeTime(tRef.current);
        } else {
          tRef.current += dt;
          placeTime(tRef.current);
        }
      }
      // flowing dash toward the school, about 14 steps a second
      if (s.map && s.loaded && now - lastFlow > 70) {
        lastFlow = now;
        s.flowT = (s.flowT + 1) % DASH_FRAMES.length;
        s.map.setPaintProperty("r-flow", "line-dasharray", DASH_FRAMES[s.flowT]);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, reduced, inView, paused, drawBus, placeTime]);

  return (
    <div ref={hostRef} className="rfx-map" data-live={ready ? "" : undefined} data-still={!inView ? "" : undefined}>
      <Poster route={route} routeIdx={routeIdx} colors={colors} focusStop={focusStop} view={view} size={size} reduced={reduced} hidden={ready} compact={compact} onPickStop={onPickStop} label={label} />
      <div ref={glRef} className="rfx-gl" role="group" aria-label={label} aria-hidden={ready ? undefined : true} />
      {children}
      {live && !ready ? <span className="rfx-loading r2-sr">Loading the map</span> : null}
    </div>
  );
}

export type { CSSProperties };
