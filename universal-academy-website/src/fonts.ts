import {
  Bricolage_Grotesque,
  Cormorant_Garamond,
  Figtree,
  Golos_Text,
  Hanken_Grotesk,
  Instrument_Sans,
  Petrona,
  Source_Sans_3,
  Tiro_Devanagari_Hindi,
} from "next/font/google";

/*
 * preload: false everywhere in this file. Turbopack hoists fonts shared by several routes into the root layout's CSS, so
 * their preload links used to land on every page, including /d and /e (15+ files they never use). The families are still
 * fetched as soon as a page's text uses them; only the early hint is gone. /d and /e declare their own fonts in
 * src/app/{d,e}/fonts.ts, which are preloaded.
 */

/* Direction A · Rooted in the Doon */
export const petrona = Petrona({ subsets: ["latin"], weight: ["200", "300", "400", "500", "600"], style: ["normal", "italic"], variable: "--font-petrona", display: "swap", preload: false });
export const hanken = Hanken_Grotesk({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-hanken", display: "swap", preload: false });

/* Direction B · Every Week Is a Story */
export const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-bricolage", display: "swap", preload: false });
export const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-figtree", display: "swap", preload: false });

/* Direction B, round 3: calmer display face replacing Bricolage */
export const instrument = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-instrument", display: "swap", preload: false });

/* Direction C · The Greenwood Standard */
export const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap", preload: false });
export const sourceSans = Source_Sans_3({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-source-sans", display: "swap", preload: false });
export const tiro = Tiro_Devanagari_Hindi({ subsets: ["devanagari", "latin"], weight: ["400"], variable: "--font-tiro", display: "swap", preload: false });
/* Golos is the face DSTU's 95th-anniversary site uses; C borrows it for wide-tracked labels. */
export const golos = Golos_Text({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-golos", display: "swap", preload: false });

/* Shared utility face (demo chrome, labels) lives in ./fonts-base.ts so the root layout does not pull in every family above. */
export { plexMono } from "./fonts-base";
