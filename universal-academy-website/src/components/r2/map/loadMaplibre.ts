import type * as MapLibre from "maplibre-gl";

export type MapLibreModule = typeof MapLibre;

let pending: Promise<MapLibreModule> | null = null;

/**
 * Loads MapLibre GL JS (and its small stylesheet) the first time it is asked for. Nothing here runs on the
 * server, and the module is only requested once the map is near the viewport. The web worker is a copy of
 * maplibre-gl-worker.mjs kept in public/media/r2/ (bundlers cannot find it from the library chunk).
 */
export function loadMaplibre(): Promise<MapLibreModule> {
  if (!pending) {
    pending = Promise.all([import("maplibre-gl"), import("maplibre-gl/dist/maplibre-gl.css")]).then(([ml]) => {
      ml.setWorkerUrl(new URL("/media/r2/maplibre-gl-worker.mjs", window.location.origin).href);
      return ml;
    });
    pending.catch(() => {
      pending = null;
    });
  }
  return pending;
}

/** True when this browser can make a WebGL context, and the visitor has not asked to save data. */
export function canRunLiveMap(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    return !!gl;
  } catch {
    return false;
  }
}
