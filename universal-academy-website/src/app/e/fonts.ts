import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";

/**
 * Final 2 · Open Book.
 * Fraunces (soft, optical-size axis) is the display face: warm and rounded where the Cinzel wordmark is formal,
 * so headlines feel friendly rather than collegiate. Plus Jakarta Sans is the very legible UI face.
 */
export const fraunces = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT"], style: ["normal", "italic"], variable: "--font-fraunces", display: "swap" });
export const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
