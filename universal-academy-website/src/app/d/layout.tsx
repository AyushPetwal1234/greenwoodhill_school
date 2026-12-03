import type { Metadata } from "next";
import SmoothScroll from "@/components/shared/SmoothScroll";
import FormsProvider from "@/components/shared/forms/FormsProvider";
import DCursor from "@/components/d/DCursor";
import { caveat, figtree, petrona } from "./fonts";
import "./d.css";
import "./day.css";

/** Cards that get a soft tilt and a light that follows the pointer (see d.css). */
const SPOT = ".d-quick a, .d-acard, .d-tile, .d-ev, .d-news__list article, .d-follow a, .d-feecards li, .d-faclist article, .d-ride__card";
const LABELS = { ".dy-view": "Drag", ".d-gal__row": "Drag", ".d-rail2": "Drag", ".d-filmlink": "Play", ".d-stagectl button:first-child": "Play", ".d-gal__item button": "Open" };

export const metadata: Metadata = { title: "Final 1 · Green Days", robots: { index: false, follow: false } };

/** Wrapper for the Final 1 · Green Days concept (a blend of A and B). */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-d ${petrona.variable} ${figtree.variable} ${caveat.variable}`} suppressHydrationWarning>
      <SmoothScroll>
        {/* FormsProvider only types a|b|c; any string works at run time (host is .dir-${theme}). */}
        <FormsProvider theme={"d" as unknown as "a"}>{children}</FormsProvider>
      </SmoothScroll>
      <DCursor spot={SPOT} labels={LABELS} />
    </div>
  );
}
