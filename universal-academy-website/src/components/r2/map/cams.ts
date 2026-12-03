import type { LngLat } from "../routeGeo";

/**
 * The static pictures (public/media/r2/routes-*.webp and school-map-*.webp) are rendered from the real map style
 * at these cameras. The SVG drawn over them uses the same projection, so pins and routes land on the right roads.
 */
export type Cam = { w: number; h: number; center: LngLat; zoom: number };

/**
 * Whole bus network (Raipur to Chandrabani, the Clock Tower down to the school at Mothrowala), rendered at
 * 1200 x 1000 CSS pixels and 2x (2400 x 2000 files) by scripts/maps/render-posters.mjs.
 */
export const ROUTES_CAM: Cam = { w: 1200, h: 1000, center: [78.0464, 30.2847], zoom: 12.1 };
/**
 * The school's neighbourhood at Mothrowala for the footer map: 1200 x 780 CSS pixels at 2x. The school sits at
 * about (660, 382), where the footer crop (schoolmap.css) zooms in.
 */
export const SCHOOL_CAM: Cam = { w: 1200, h: 780, center: [78.02308, 30.24474], zoom: 14.4 };

export const POSTER_FILES = {
  d: { light: "/media/r2/routes-d-light.webp", dark: "/media/r2/routes-d-dark.webp" },
  e: { light: "/media/r2/routes-e-light.webp", dark: "/media/r2/routes-e-dark.webp" },
} as const;

const TILE = 512;

/** Web Mercator, as the map uses it: lng/lat to pixels inside the camera's picture. */
export function project(cam: Cam, [lng, lat]: LngLat): { x: number; y: number } {
  const world = TILE * Math.pow(2, cam.zoom);
  const wx = ((lng + 180) / 360) * world;
  const s = Math.sin((lat * Math.PI) / 180);
  const wy = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world;
  const c = cam.center;
  const cx = ((c[0] + 180) / 360) * world;
  const cs = Math.sin((c[1] * Math.PI) / 180);
  const cy = (0.5 - Math.log((1 + cs) / (1 - cs)) / (4 * Math.PI)) * world;
  return { x: wx - cx + cam.w / 2, y: wy - cy + cam.h / 2 };
}
