import Placeholder from "@/components/shared/Placeholder";
import { thisWeek } from "@/content/school";
import Episode from "./Episode";
import Archive from "./Archive";
import { RevealSection } from "./Reveal";

export default function ThisWeek() {
  return (
    <RevealSection id="this-week" className="b-panel b-grain g-mint" aria-labelledby="b-week-title">
      <div className="b-mesh" data-drift aria-hidden style={{ "--m1": "rgba(255,255,255,.7)", "--m2": "rgba(225,235,240,.8)", "--m3": "rgba(243,233,216,.7)" } as React.CSSProperties} />
      <div className="b-wrap py-[clamp(64px,8vw,170px)]">
        <div className="mb-10 grid items-end gap-6 lg:mb-14 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="b-eyebrow" data-reveal="up">
              This week at school
            </p>
            <h2 id="b-week-title" className="b-h2 mt-5" data-split>
              Every week is an episode.
            </h2>
          </div>
          <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end lg:text-right" data-reveal="up">
            <span className="b-chip">
              <span className="b-live" />
              Episode {thisWeek.week} · {thisWeek.range}
            </span>
            <p className="max-w-[38ch] text-[15px] text-[var(--muted)]">
              Sixty seconds, six days in the life of the school. It plays on its own when you scroll to it. Scrub, skip a day or pause.
            </p>
            <Placeholder status="sample" label="Sample week · calendar to come" />
          </div>
        </div>
        <Episode />
        <p className="sr-only">{thisWeek.note}</p>
        <div className="mt-[clamp(72px,9vw,128px)]">
          <Archive />
        </div>
      </div>
    </RevealSection>
  );
}
