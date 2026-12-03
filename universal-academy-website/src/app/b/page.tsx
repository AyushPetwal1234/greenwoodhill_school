import Preloader from "@/components/b/Preloader";
import Cursor from "@/components/shared/cursor/Cursor";
import "./b-fx.css";
import "./b-extras.css";
import "./tiffin.css";
import Nav from "@/components/b/Nav";
import Tiffin from "@/components/b/Tiffin";
import Marquee from "@/components/b/Marquee";
import Discover from "@/components/b/Discover";
import ThisWeek from "@/components/b/ThisWeek";
import WhyStack from "@/components/b/WhyStack";
import Achievements from "@/components/b/Achievements";
import Results from "@/components/b/Results";
import Rewards from "@/components/b/Rewards";
import Film from "@/components/b/Film";
import News from "@/components/b/News";
import DayBoarding from "@/components/b/DayBoarding";
import Gallery from "@/components/b/Gallery";
import Humans from "@/components/b/Humans";
import Follow from "@/components/b/Follow";
import Footer from "@/components/b/Footer";

/** Buttons the shared cursor wraps and pulls; `data-still` opts a button out. */
const MAGNETIC = ".b-btn:not([data-still]), .b-round, .film-pill";
/** Cards that get --mx/--my/--px/--py for the tilt + sheen in b-fx.css. */
const SPOT = ".ach-card, .icard, .soc, .dcard, .ev-card, .b-desk, .rw-card, .gal-feature, .gal-thumb, .bubble";

/** Direction B · Every Week Is a Story. */
export default function Page() {
  return (
    <>
      <Preloader />
      <Nav />
      <main>
        <Tiffin />
        <Marquee />
        <Discover />
        <ThisWeek />
        <WhyStack />
        <Achievements />
        <Results />
        <Rewards />
        <Film />
        <News />
        <DayBoarding />
        <Gallery />
        <Humans />
        <Follow />
      </main>
      <Footer />
      <Cursor skin="b" magnetic={MAGNETIC} spot={SPOT} />
    </>
  );
}
