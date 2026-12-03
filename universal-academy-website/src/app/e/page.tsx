import CmsLive from "@/components/cms/CmsLive";
import Bento from "@/components/e/Bento";
import Shell from "@/components/e/Chrome";
import Hero from "@/components/e/Hero";
import NoticesLive from "@/components/cms/live/NoticesLive";
import Reveal from "@/components/e/Reveal";
import { Academics, Achievements, AskBand, Defence, Follow, GallerySection, QuickAccess, Rewards, SectionHead, Welcome, WhyUs } from "@/components/e/Sections";

export default function Page() {
  return (
    <CmsLive>
    <Shell>
      <Hero />
      <Reveal>
        <QuickAccess />
        <Welcome />
        <section className="e-wrap bento-sec" aria-labelledby="tiles-h">
          <SectionHead kicker="School in your pocket" title="Everything parents ask for, one tap away" id="tiles-h" />
          <Bento />
        </section>
        <AskBand />
        <WhyUs />
        <Academics />
        <Achievements />
        <Rewards />
        <Defence />
        <GallerySection />
        <NoticesLive variant="e" />
        <Follow />
      </Reveal>
    </Shell>
    </CmsLive>
  );
}
