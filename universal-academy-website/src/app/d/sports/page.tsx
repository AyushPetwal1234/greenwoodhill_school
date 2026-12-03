import type { Metadata } from "next";
import CmsLive from "@/components/cms/CmsLive";
import Image from "next/image";
import Link from "next/link";
import { EnquiryForm, HouseBoard, SportsHub, ToConfirm } from "@/components/r2";
import { facilities, sportsDay, sportsTrials } from "@/content/r2/sports";
import { achievements, stats } from "@/content/school";
import { img } from "@/content/media";
import { Shell } from "@/components/d/Chrome";
import { DemoNote, Head, Section } from "@/components/d/Bits";
import { ContactPanel, PageHero } from "@/components/d/PageParts";
import Reveal from "@/components/d/Reveal";
import Icon from "@/components/d/icons";

export const metadata: Metadata = { title: "Sports · Green Days" };

const EXTRA: Record<string, string[]> = { field: ["sport-field-girl", "sport-yellow"], kg: ["kg-activity", "sport-play"] };

export default function Page() {
  const used = new Set<string>(["sport-pyramid", "sport-hurdles", "sport-fencing"]);
  const wins = achievements.filter((a) => a.category === "Sports");
  return (
    <CmsLive>
    <Shell>
      <PageHero
        tone="orange"
        crumb="Sports"
        kicker="Sports at Greenwood"
        title={<>Every child on <em>the field</em></>}
        lead={`Cricket on a ${stats.cricket.value.toLocaleString("en-IN")} sq ft ground, basketball, fencing, roller skating and taekwondo, with football, chess and athletics too.`}
        photos={["sport-pyramid", "sport-hurdles", "sport-fencing"]}
      >
        <Link href="#enquire" className="d-btn d-btn--orange d-btn--lg">Sports enquiry <Icon name="arrow" size={18} /></Link>
        <Link href="#hub" className="d-btn d-btn--line d-btn--lg">Find your game</Link>
      </PageHero>

      <Section id="hub" className="d-hubsec">
        <Head kicker="Find your game" title={<>Pick a sport, <em>see who trains and when</em></>} />
        <Reveal><SportsHub /></Reveal>
      </Section>

      <Section id="house-cup" className="d-cupsec">
        <Head kicker="Inter-house" title={<>The <em>house cup</em></>} sub="Every sport, every tournament and every published student post earns points for a house." />
        <Reveal className="d-cupsec__card"><HouseBoard compact /></Reveal>
      </Section>

      <Section id="facilities" className="d-fac">
        <Head kicker="Where they play" title={<>Space to <em>run, jump and rest</em></>} />
        <ul className="d-faclist">
          {facilities.filter((f) => f.id !== "court").map((f, i) => {
            // never repeat a photo on the page: take the first unused one, or show a text card
            const key = f.id === "court" ? undefined : [...f.media, ...(EXTRA[f.id] ?? [])].find((k) => !used.has(k));
            if (key) used.add(key);
            const m = key ? img(key) : null;
            return (
              <Reveal as="li" key={f.id} delay={i * 70}>
                <article>
                  {m && <div className="d-faclist__img"><Image src={m.src} alt={m.alt} fill sizes="(max-width: 639px) 90vw, (max-width: 1023px) 46vw, 300px" /></div>}
                  <h3>{f.name} <ToConfirm status={f.status} className="d-tag" /></h3>
                  <p>{f.fact}</p>
                </article>
              </Reveal>
            );
          })}
        </ul>
        {facilities.filter((f) => f.id === "court").map((f) => (
          <p key={f.id} className="d-facnote"><b>{f.name}.</b> {f.fact} <ToConfirm status={f.status} className="d-tag" /></p>
        ))}
      </Section>

      <Section id="sports-day" className="d-sday">
        <Head tone="light" kicker="Tournaments and events" title={<>Match days <em>on our own ground</em></>} sub={`The ${sportsDay.title}, hosted on the school's own cricket ground; fencing at Fencing Association of Uttarakhand events; and the school chess competition. Tournament dates are to be confirmed.`} />
        <ul className="d-sday__row">
          {["sport-cricket", "sportsday-crowd", "sport-chess", "sportsday-tent", "award-podium"].filter((k) => !used.has(k)).slice(0, 4).map((k, i) => {
            const m = img(k);
            return (
              <Reveal as="li" key={k} delay={i * 80}>
                <div><Image src={m.src} alt={m.alt} fill sizes="(max-width: 639px) 70vw, 280px" /></div>
              </Reveal>
            );
          })}
        </ul>
        {wins.length > 0 && (
          <ul className="d-sday__wins">
            {wins.map((w) => (
              <li key={w.title}>
                <b>{w.title}</b>
                <span>{w.year}</span> <ToConfirm status={w.status} className="d-tag" />
                <p>{w.body}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section id="enquire" className="d-enq">
        <div className="d-split d-split--form d-split--top">
          <div>
            <Head kicker="Sports enquiry" title={<>Ask the <em>sports department</em></>} sub={sportsTrials.text} />
            <ToConfirm status={sportsTrials.status} className="d-tag" />
          </div>
            <Reveal><ContactPanel what={["Your child's name and class", "The sport or sports they like", "Any past training or matches", "A phone number the sports department can call"]} /></Reveal>
        </div>
        <Reveal className="d-enq2__form"><EnquiryForm kind="sports" layout="inline" /></Reveal>
      </Section>
      <div className="d-wrap"><DemoNote /></div>
    </Shell>
    </CmsLive>
  );
}
