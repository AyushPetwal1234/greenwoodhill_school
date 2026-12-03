import { Caveat, Figtree, Petrona } from "next/font/google";

/**
 * Green Days fonts. Variable files (no `weight` list), so each family is one latin file (plus one italic for
 * Petrona) instead of one file per weight. Only Petrona and Figtree are preloaded; Caveat (small hand notes) is not.
 */
export const petrona = Petrona({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-petrona", display: "swap" });
export const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });
/** The hand that writes the small notes in Green Days. */
export const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap", preload: false });
