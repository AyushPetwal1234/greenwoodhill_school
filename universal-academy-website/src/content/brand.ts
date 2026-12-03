/**
 * Brand data for Greenwood Hills School. The files in /public/brand/v2 are built by
 * scripts/build-brand-greenwood.py from the crest on the school's website (a raster stand-in until the
 * school sends a vector file); paths and names stay the same when they are swapped.
 */
export const brandV2 = {
  short: "GHS",
  name: "Greenwood Hills School",
  place: "Dehradun",
  tagline: "Dedicated to Excellence",
  /**
   * The site's UI colours (unchanged from the template). The crest itself is deep green #0f5a2a and sun yellow
   * #f2e205.
   */
  colors: {
    green: "#007046",
    globe: "#2b6848",
    orange: "#fd4c0e",
    charcoal: "#3a3a3a",
    crestGreen: "#0f5a2a",
    crestYellow: "#f2e205",
  },
  logo: {
    mark: "/brand/v2/mark.svg",
    markMono: "/brand/v2/mark-mono.svg",
    horizontal: "/brand/v2/lockup-horizontal.svg",
    horizontalTagline: "/brand/v2/lockup-horizontal-tagline.svg",
    horizontalLight: "/brand/v2/lockup-horizontal-light.svg",
    stacked: "/brand/v2/lockup-stacked.svg",
    stackedTagline: "/brand/v2/lockup-stacked-tagline.svg",
    stackedLight: "/brand/v2/lockup-stacked-light.svg",
    uad: "/brand/v2/uad.svg",
    uadLight: "/brand/v2/uad-light.svg",
    icon: "/brand/v2/icon.png",
    markPng: "/brand/v2/mark@2x.png",
  },
  /** Width / height of each SVG's viewBox, for next/image or <img>. */
  size: {
    mark: { width: 161, height: 177 },
    horizontal: { width: 544, height: 177 },
    horizontalTagline: { width: 544, height: 216 },
    stacked: { width: 314, height: 338 },
    stackedTagline: { width: 314, height: 368 },
    uad: { width: 161, height: 246 },
  },
  /** Wordmark typeface the logo files use. `uad` / `uadLight` hold the "GHS" monogram (file names kept). */
  wordmarkFont: "Cinzel",
} as const;
