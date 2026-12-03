import Preloader from "@/components/a/Preloader";
import Nav from "@/components/a/Nav";
import Hero from "@/components/a/Hero";
import Discover from "@/components/a/Discover";
import Stages from "@/components/a/Stages";
import Film from "@/components/a/Film";
import ThisWeek from "@/components/a/ThisWeek";
import Achievements from "@/components/a/Achievements";
import Results from "@/components/a/Results";
import Rewards from "@/components/a/Rewards";
import News from "@/components/a/News";
import DayBoarding from "@/components/a/DayBoarding";
import Gallery from "@/components/a/Gallery";
import Testimonials from "@/components/a/Testimonials";
import Connect from "@/components/a/Connect";
import Footer from "@/components/a/Footer";
import "./a-r4.css";

/** Direction A · Rooted in the Doon: a day in the valley, dawn to dusk. */
export default function Page() {
  return (
    <>
      <Preloader />
      <Nav />
      <main className="a-main">
        <Hero />
        <Discover />
        <Stages />
        <Film />
        <ThisWeek />
        <Achievements />
        <Results />
        <Rewards />
        <News />
        <DayBoarding />
        <Gallery />
        <Testimonials />
        <Connect />
      </main>
      <Footer />
    </>
  );
}
