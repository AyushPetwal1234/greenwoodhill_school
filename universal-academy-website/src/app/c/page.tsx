import Preloader from "@/components/c/Preloader";
import Header from "@/components/c/Header";
import Stack, { Chapter } from "@/components/c/Stack";
import SealHero from "@/components/c/SealHero";
import Discover from "@/components/c/Discover";
import Leadership from "@/components/c/Leadership";
import Legacy from "@/components/c/Legacy";
import { Statement, Stages } from "@/components/c/Stages";
import Excellence from "@/components/c/Excellence";
import Gazette from "@/components/c/Gazette";
import { Achievements, Results } from "@/components/c/Honours";
import Rewards from "@/components/c/Rewards";
import News from "@/components/c/News";
import DayBoarding from "@/components/c/DayBoarding";
import Gallery from "@/components/c/Gallery";
import Testimonials from "@/components/c/Testimonials";
import Footer from "@/components/c/Footer";
import DeskModal from "@/components/c/DeskModal";
import Ambient from "@/components/c/Ambient";
import FilmStrip from "@/components/c/FilmStrip";
import Facilities from "@/components/c/Facilities";
import Cursor from "@/components/shared/cursor/Cursor";
import { school } from "@/content/school";
import "./c-fx.css";
import "./seal.css";

/** Direction C · The Greenwood Standard. Established, assured, ceremonial. */
export default function Page() {
  return (
    <>
      <Preloader />
      <Header />
      <main className="c-main">
        <Stack>
          <Chapter tone="night" label={`${school.name}, ${school.city}`} className="c-chapter--hero">
            <SealHero />
          </Chapter>
          <Chapter id="about" tone="ivory" label={`Discover ${school.name}`}>
            <Discover />
          </Chapter>
          <Chapter id="leadership" tone="green" label="Leadership">
            <Leadership />
          </Chapter>
          <Chapter id="alumni" tone="graphite" label="Legacy">
            <Legacy />
          </Chapter>
        </Stack>
        <Statement />
        <FilmStrip />
        <Stages />
        <Facilities />
        <Excellence />
        <Gazette />
        <Achievements />
        <Results />
        <Rewards />
        <News />
        <DayBoarding />
        <Gallery />
        <Testimonials />
      </main>
      <Footer />
      <DeskModal />
      <Ambient />
      <Cursor
        skin="c"
        magnetic=".c-btn, .c-round, .c-header__apply"
        spot=".c-ach__card, .c-board, .c-glance__fig, .c-topper, .c-gz__col, .c-gz__issue, .c-notice__link, .c-ev, .c-fac, .c-dbc, .c-leader, .c-frame-item__btn"
      />
      <div className="c-grain" aria-hidden />
    </>
  );
}
