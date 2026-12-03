import { IBM_Plex_Mono } from "next/font/google";

/**
 * The only font the root layout loads (for every route): the small mono labels of the demo chrome.
 * Kept apart from ./fonts.ts, which declares every concept's families: importing that file from the root layout
 * made each page ship the @font-face rules (and preload links) of all of them.
 */
export const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap", preload: false });
