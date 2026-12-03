import { Bricolage_Grotesque, Caveat } from "next/font/google";

/**
 * Direction B's own faces for the "Tiffin Time" hero.
 * Bricolage is loaded as the variable font with its optical-size axis (the hero headline is set at opsz 96);
 * it keeps the shared `--font-bricolage` name so the form modal's display face is unchanged.
 * Caveat is the hand that writes the notes next to the objects.
 */
export const bricolageVar = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--font-bricolage", display: "swap", preload: false });
export const caveat = Caveat({ subsets: ["latin"], weight: ["700"], variable: "--font-caveat", display: "swap", preload: false });
