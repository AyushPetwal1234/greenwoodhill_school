import type { Metadata } from "next";
import { hanken, petrona } from "@/fonts";
import SmoothScroll from "@/components/shared/SmoothScroll";
import FormsProvider from "@/components/shared/forms/FormsProvider";
import Cursor from "@/components/shared/cursor/Cursor";
import "./a.css";
import "./a-fx.css";

export const metadata: Metadata = { title: "A · Rooted in the Doon" };

/** Buttons that lean toward the pointer and that the cursor ring wraps around. */
const MAGNETIC = ".a-btn:not(.a-btn--line), .a-round, .a-nav__apply, .a-tour, .a-player__btn, .sx-k, .sx-btn--solid, .sx-icon-btn";
/** Elements that get pointer coordinates for the sunlight glow (see a-fx.css). */
const SPOT = ".a-stopcard__img, .a-wk__img, .a-sum__img, .a-event__img, .a-fig__img, .a-mos__tile, .a-dbc, .a-desk, .a-tops__card, .a-f2__card, .sx-tile";
/** Cursor labels, only on things that do something when clicked. */
const LABELS = {
  ".a-mos__btn": "View",
  ".a-desk": "Read",
  ".a-playpill": "Play",
  ".a-weekplay": "Play",
  ".a-notice__a": "Read",
  ".a-follow__a": "Follow",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-a ${petrona.variable} ${hanken.variable}`}>
      <SmoothScroll>
        <FormsProvider theme="a">{children}</FormsProvider>
      </SmoothScroll>
      <Cursor skin="a" magnetic={MAGNETIC} spot={SPOT} labels={LABELS} />
    </div>
  );
}
