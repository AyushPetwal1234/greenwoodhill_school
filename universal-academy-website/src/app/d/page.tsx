import CmsLive from "@/components/cms/CmsLive";
import { Shell } from "@/components/d/Chrome";
import Hero from "@/components/d/Hero";
import { QuickAccess } from "@/components/d/QuickAccess";
import { Achievements, AdmissionsBand, Ask, BusBand, DayBoarding, Defence, Follow, SportsBand, VoicesBand, Welcome, Why } from "@/components/d/Sections";
import WeekLive from "@/components/cms/live/WeekLive";
import NoticesLive from "@/components/cms/live/NoticesLive";
import Gallery from "@/components/d/Gallery";
import { DemoNote } from "@/components/d/Bits";

/** Final 1 · Green Days: the homepage. Information first, the 3D campus as something you can use. */
export default function Page() {
  return (
    <CmsLive>
    <Shell>
      <Hero />
      <QuickAccess />
      <Welcome />
      <WeekLive />
      <Why />
      <AdmissionsBand />
      <SportsBand />
      <BusBand />
      <VoicesBand />
      <Achievements />
      <Defence />
      <DayBoarding />
      <Gallery />
      <NoticesLive variant="d" />
      <Ask />
      <Follow />
      <div className="d-wrap"><DemoNote /></div>
    </Shell>
    </CmsLive>
  );
}
