import { LAND, MASK_LEFT, MASK_STEP, MASK_TOP } from "@/content/alumni-landmask";

/** Shared geometry for the dot-matrix alumni maps (public world map and the portal mini map). */
export const S = 10; // px per mask cell
export const X0 = 170; // crop: from ~136°W
export const Y_MAX = 50 * S; // crop: to ~48°S
export const MAP_W = S * 144 - X0;
export const lonX = (lon: number) => ((lon - MASK_LEFT) / MASK_STEP) * S + S / 2;
export const latY = (lat: number) => ((MASK_TOP - lat) / MASK_STEP) * S + S / 2;

export const DOTS = (() => {
  let d = "";
  LAND.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== "#") continue;
      const x = c * S + S / 2;
      const y = r * S + S / 2;
      if (x < X0 || y > Y_MAX) continue;
      d += `M${x} ${y}h0`;
    }
  });
  return d;
})();

/** Dehradun, where every arc starts. */
export const HOME = { lat: 30.32, lon: 78.03 };
