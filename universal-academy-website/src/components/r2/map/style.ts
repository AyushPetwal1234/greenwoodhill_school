import type { StyleSpecification, LayerSpecification, ExpressionSpecification } from "maplibre-gl";
import { mix, type Palette } from "./palette";

/** Free, key-less vector tiles from OpenFreeMap (OpenMapTiles schema, data from OpenStreetMap). */
export const TILES_URL = "https://tiles.openfreemap.org/planet";
export const GLYPHS_URL = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
export const ATTRIBUTION = '<a href="https://openfreemap.org" target="_blank" rel="noopener">© OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>';
export const ATTRIBUTION_TEXT = "© OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors";

const SRC = "openmaptiles";
const FONT = ["Noto Sans Regular"];
const FONT_BOLD = ["Noto Sans Bold"];

type Stops = [number, number][];
const interp = (stops: Stops, base = 1.4): ExpressionSpecification => ["interpolate", ["exponential", base], ["zoom"], ...stops.flat()] as ExpressionSpecification;
const cls = (...c: string[]): ExpressionSpecification => ["in", ["get", "class"], ["literal", c]] as ExpressionSpecification;
const notTunnel: ExpressionSpecification = ["!=", ["get", "brunnel"], "tunnel"];

export type StyleOptions = {
  /** Draw only a group of layers (the illustrated map renders fills and ink separately). */
  only?: "fills" | "roads" | "labels";
  /** Label sizes are multiplied by this (the footer map uses larger, calmer text). */
  labelScale?: number;
  /** Which labels to draw. "quiet" keeps only places, big roads and rivers. */
  labels?: "full" | "quiet" | "none";
  /** Road widths are multiplied by this (the illustrated map draws bolder ink lines). */
  roadScale?: number;
  /** Transparent background: used when layers are composited later. */
  clear?: boolean;
};

export function buildStyle(p: Palette, o: StyleOptions = {}): StyleSpecification {
  const ls = o.labelScale ?? 1;
  const L: LayerSpecification[] = [];
  const want = (g: "fills" | "roads" | "labels") => !o.only || o.only === g;
  const lab = o.labels ?? "full";

  if (want("fills")) {
    L.push({ id: "bg", type: "background", paint: { "background-color": o.clear ? "rgba(0,0,0,0)" : p.land } });
    L.push(
      { id: "landcover-farm", type: "fill", source: SRC, "source-layer": "landcover", filter: ["in", ["get", "class"], ["literal", ["farmland", "grass"]]] as unknown as ExpressionSpecification, paint: { "fill-color": p.farm, "fill-opacity": 0.45 } },
      { id: "landcover-wood", type: "fill", source: SRC, "source-layer": "landcover", filter: ["==", ["get", "class"], "wood"], paint: { "fill-color": p.wood, "fill-opacity": 0.5 } },
      { id: "landuse-res", type: "fill", source: SRC, "source-layer": "landuse", filter: cls("residential", "suburb", "neighbourhood"), minzoom: 8, paint: { "fill-color": p.residential } },
      { id: "landuse-built", type: "fill", source: SRC, "source-layer": "landuse", filter: cls("industrial", "commercial", "retail", "school", "hospital", "university", "college", "kindergarten", "military", "railway"), minzoom: 10, paint: { "fill-color": p.built, "fill-opacity": 0.55 } },
      { id: "landuse-green", type: "fill", source: SRC, "source-layer": "landuse", filter: cls("cemetery", "playground", "pitch", "stadium", "track"), paint: { "fill-color": p.park, "fill-opacity": 0.4 } },
      { id: "park", type: "fill", source: SRC, "source-layer": "park", paint: { "fill-color": p.park, "fill-opacity": 0.55 } },
      { id: "water", type: "fill", source: SRC, "source-layer": "water", filter: notTunnel, paint: { "fill-color": p.water } },
      { id: "water-edge", type: "line", source: SRC, "source-layer": "water", filter: notTunnel, minzoom: 11, paint: { "line-color": p.waterEdge, "line-opacity": 0.5, "line-width": interp([[11, 0.4], [16, 1.2]]) } },
      { id: "waterway-big", type: "line", source: SRC, "source-layer": "waterway", filter: cls("river"), paint: { "line-color": p.water, "line-width": interp([[8, 0.6], [12, 3], [15, 9], [18, 28]]) } },
      { id: "waterway-small", type: "line", source: SRC, "source-layer": "waterway", filter: cls("stream", "canal", "drain", "ditch"), minzoom: 12, paint: { "line-color": p.water, "line-opacity": 0.9, "line-width": interp([[12, 0.5], [15, 1.6], [18, 5]]) } },
      { id: "building", type: "fill", source: SRC, "source-layer": "building", minzoom: 14.6, paint: { "fill-color": p.building, "fill-opacity": interp([[14.6, 0], [16, 0.9]]) } },
    );
  }

  if (want("roads")) {
    if (o.clear || o.only === "roads") L.push({ id: "bg-clear", type: "background", paint: { "background-color": "rgba(0,0,0,0)" } });
    const base = (id: string, filter: ExpressionSpecification, minzoom: number, paint: Record<string, unknown>): LayerSpecification =>
      ({ id, type: "line", source: SRC, "source-layer": "transportation", filter, minzoom, layout: { "line-cap": "round", "line-join": "round" }, paint }) as LayerSpecification;
    const f = (...c: string[]) => ["all", cls(...c), ["!=", ["get", "brunnel"], "tunnel"]] as unknown as ExpressionSpecification;
    L.push(
      base("rail", cls("rail", "transit"), 12, { "line-color": p.rail, "line-opacity": 0.55, "line-width": 1, "line-dasharray": [4, 3] }),
      base("path", f("path", "pedestrian"), 15.5, { "line-color": p.roadMinorCase, "line-opacity": 0.7, "line-width": 0.8, "line-dasharray": [2, 2] }),
      base("minor-hair", f("minor", "service", "track"), 13, { "line-color": p.roadMinorCase, "line-opacity": interp([[13, 0.5], [14.4, 0.9], [15.6, 0]]), "line-width": interp([[13, 0.35], [14.6, 0.8]]) }),
      base("minor-case", f("minor", "service", "track"), 14.6, { "line-color": p.roadMinorCase, "line-width": interp([[14.6, 1], [16, 4.4], [18, 13]]) }),
      base("minor", f("minor", "service", "track"), 13.2, { "line-color": p.roadMinor, "line-opacity": interp([[13.2, 0.55], [14.6, 1]]), "line-width": interp([[13.2, 0.5], [14.6, 0.9], [16, 3.2], [18, 11]]) }),
      base("major-case", f("tertiary", "secondary", "primary"), 10.5, { "line-color": p.roadMajorCase, "line-width": interp([[10.5, 0.9], [12, 2.2], [14, 4.6], [16, 8.6], [18, 21]]) }),
      base("major", f("tertiary", "secondary", "primary"), 10.5, { "line-color": p.roadMajor, "line-width": interp([[10.5, 0.4], [12, 1.2], [14, 3], [16, 6.6], [18, 18.5]]) }),
      base("trunk-case", f("trunk", "motorway"), 8, { "line-color": p.roadTrunkCase, "line-width": interp([[8, 1.2], [12, 3.2], [14, 5.6], [16, 10.4], [18, 24]]) }),
      base("trunk", f("trunk", "motorway"), 8, { "line-color": p.roadTrunk, "line-width": interp([[8, 0.5], [12, 1.8], [14, 3.8], [16, 8], [18, 21]]) }),
    );
  }

  if (want("labels") && lab !== "none") {
    const halo = { "text-halo-color": p.halo, "text-halo-width": 1.6 * Math.min(1.4, ls), "text-halo-blur": 0.4 };
    const name: ExpressionSpecification = ["coalesce", ["get", "name_en"], ["get", "name:latin"], ["get", "name"]] as unknown as ExpressionSpecification;
    const size = (stops: Stops) => interp(stops.map(([z, v]) => [z, v * ls] as [number, number]), 1.2);
    L.push(
      {
        id: "label-water", type: "symbol", source: SRC, "source-layer": "water_name", minzoom: 10,
        layout: { "text-field": name, "text-font": ["Noto Sans Italic"], "text-size": size([[10, 11], [15, 13]]), "text-letter-spacing": 0.12 },
        paint: { "text-color": p.labelWater, ...halo },
      },
      {
        id: "label-waterway", type: "symbol", source: SRC, "source-layer": "waterway", minzoom: 12, filter: cls("river"),
        layout: { "text-field": name, "text-font": ["Noto Sans Italic"], "text-size": size([[12, 10.5], [16, 12.5]]), "symbol-placement": "line", "text-letter-spacing": 0.1 },
        paint: { "text-color": p.labelWater, ...halo },
      },
      {
        id: "label-road-major", type: "symbol", source: SRC, "source-layer": "transportation_name", minzoom: 12.2,
        filter: cls("trunk", "primary", "secondary", "motorway", ...(lab === "full" ? ["tertiary"] : [])),
        layout: { "text-field": name, "text-font": FONT, "text-size": size([[12.2, 10], [16, 12]]), "symbol-placement": "line", "text-letter-spacing": 0.06, "text-max-angle": 28, "symbol-spacing": 320 },
        paint: { "text-color": p.labelSoft, ...halo },
      },
    );
    if (lab === "full") {
      L.push({
        id: "label-road-minor", type: "symbol", source: SRC, "source-layer": "transportation_name", minzoom: 14.6, filter: cls("minor", "service"),
        layout: { "text-field": name, "text-font": FONT, "text-size": size([[14.6, 9.5], [17, 11]]), "symbol-placement": "line", "text-max-angle": 28 },
        paint: { "text-color": p.labelSoft, ...halo },
      });
    }
    L.push(
      {
        id: "label-place-small", type: "symbol", source: SRC, "source-layer": "place", minzoom: 11.2,
        filter: cls("suburb", "neighbourhood", "quarter", "hamlet", "village", "isolated_dwelling"),
        layout: {
          "text-field": name, "text-font": FONT, "text-size": size([[11.2, 10.5], [15, 12.5]]), "text-transform": "uppercase", "text-letter-spacing": 0.14, "text-max-width": 7,
          "symbol-sort-key": ["case", ["==", ["get", "class"], "suburb"], 0, ["==", ["get", "class"], "village"], 1, 2],
        },
        paint: { "text-color": p.labelSoft, ...halo },
      },
      {
        id: "label-place-town", type: "symbol", source: SRC, "source-layer": "place", minzoom: 6, filter: cls("city", "town"),
        layout: { "text-field": name, "text-font": FONT_BOLD, "text-size": size([[6, 12], [11, 17], [14, 21]]), "text-letter-spacing": 0.04 },
        paint: { "text-color": p.label, ...halo },
      },
    );
  }

  if (o.roadScale && o.roadScale !== 1) {
    const k = o.roadScale;
    for (const l of L) {
      const w = (l as { paint?: Record<string, unknown> }).paint?.["line-width"];
      if (l.type === "line" && /^(minor|major|trunk|path)/.test(l.id) && Array.isArray(w)) {
        (l as { paint: Record<string, unknown> }).paint["line-width"] = w.map((v, i) => (i >= 4 && i % 2 === 0 ? (v as number) * k : v));
      } else if (l.type === "line" && /^(minor|major|trunk)/.test(l.id) && typeof w === "number") {
        (l as { paint: Record<string, unknown> }).paint["line-width"] = w * k;
      }
    }
  }

  return {
    version: 8,
    name: "School bus routes",
    glyphs: GLYPHS_URL,
    sources: { [SRC]: { type: "vector", url: TILES_URL, attribution: ATTRIBUTION } },
    layers: L,
  };
}

/** A quieter tint for the routes that are not selected. */
export const dimRoute = (color: string, p: Palette) => mix(color, p.land, 0.5);
