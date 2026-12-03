import CmsLive from "@/components/cms/CmsLive";
import Image from "next/image";
import { HouseBoard, SportsHub, ToConfirm } from "@/components/r2";
import Shell from "@/components/e/Chrome";
import FormSplit from "@/components/e/FormSplit";
import Reveal from "@/components/e/Reveal";
import { SectionHead } from "@/components/e/Sections";
import { SubHero } from "@/components/e/SubParts";
import { img } from "@/content/media";
import { achievements, facilities, school } from "@/content/school";

export const metadata = { title: `Sports · ${school.fullName}` };

/** Sports facilities from the school's Facilities page (school.ts). */
const SPORT_FACILITIES = ["Cricket ground", "Basketball court", "Activity room"];
/** The inter-school tournament Greenwood hosted (gallery; dates to confirm), shown in three of the school's photos. */
const DDPSA = achievements.find((a) => a.title.startsWith("DDPSA"));
const DDPSA_MEDIA = ["sport-pyramid", "sportsday-crowd", "campus-sprint"];

export default function Page() {
  const sa = achievements.filter((a) => a.category === "Sports");
  const fac = facilities.filter((f) => SPORT_FACILITIES.includes(f.name));
  return (
    <CmsLive>
    <Shell>
      <SubHero image="sport-hurdles" slot="e-sports-hero" crumb="Sports" kicker="Sports at Greenwood" title="Bat, bowl, skate, play." lede="Cricket on a 60,000 sq ft ground, a basketball court, fencing, roller skating and taekwondo, with football, chess and athletics too.">
        <a href="#enquire" className="e-btn e-btn--orange">Sports enquiry</a>
        <a href="#hub" className="e-btn e-btn--glass">Find your game</a>
      </SubHero>
      <Reveal>
        <section id="hub" className="e-wrap"><SportsHub /></section>
        <section id="house" className="e-wrap" aria-label="The house cup"><HouseBoard /></section>

        <section className="e-wrap" aria-labelledby="fac-h">
          <SectionHead kicker="Facilities" title="Where it happens" id="fac-h" />
          <ul className="feat">
            {fac.map((f) => {
              const m = img(f.image);
              return (
                <li key={f.name} className="feat__c" data-r>
                  <Image src={m.src} alt={m.alt} fill sizes="(max-width: 767px) 92vw, 33vw" />
                  <div><b>{f.name}</b><p>{f.detail}</p></div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="e-wrap" aria-labelledby="day-h">
          <SectionHead kicker="The big day" title={DDPSA?.title ?? "Inter-school cricket"} id="day-h" lede={`${DDPSA?.body ?? "Greenwood's ground hosted an inter-school cricket tournament."} Dates to be confirmed with the school.`} />
          <ul className="feat">
            {DDPSA_MEDIA.map((k) => {
              const m = img(k);
              return (
                <li key={k} className="feat__c" data-r><Image src={m.src} alt={m.alt} fill sizes="(max-width: 767px) 92vw, 33vw" /></li>
              );
            })}
          </ul>
        </section>

        {sa.length > 0 && (
          <section className="e-wrap" aria-labelledby="sa-h">
            <SectionHead kicker="Achievements" title="On the podium" id="sa-h" />
            <ul className="feat feat--two">
              {sa.map((a) => {
                const m = img(a.image ?? "award-podium");
                return (
                  <li key={a.title} className="feat__c" data-r>
                    <Image src={m.src} alt={m.alt} fill sizes="(max-width: 767px) 92vw, 50vw" />
                    <div><b>{a.title}</b><p>{a.body}</p><ToConfirm status={a.status} /></div>
                  </li>
                );
              })}
              <li className="feat__c" data-r>
                <Image src={img("sport-skating").src} alt={img("sport-skating").alt} fill sizes="(max-width: 767px) 92vw, 50vw" />
                <div><b>Roller skating</b><p>Helmets and pads on: one of the sports students take up on campus.</p></div>
              </li>
            </ul>
          </section>
        )}

        <FormSplit id="enquire" kind="sports" photo="sport-football" kicker="Join in" title="Sports enquiry and trials" lede="Tell the sports department which game your child loves." />
        <p className="e-wrap demo-note">Demo · sample data. Training times and coaches are to be confirmed by the school.</p>
      </Reveal>
    </Shell>
    </CmsLive>
  );
}
