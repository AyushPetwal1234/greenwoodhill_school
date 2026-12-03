import SlotImage from "@/components/r2/SlotImage";
import Image from "next/image";
import Link from "next/link";
import { achievements, dayBoarding, leaders, news, rewards as schoolRewards, school, stages, stats, transport, welcome } from "@/content/school";
import { img } from "@/content/media";
import { transportFacts } from "@/content/r2/transport";
import { defence } from "@/content/r2/defence";
import { AskUA, DefenceFamilies, HouseBoard, ResultsHighlights, RouteFinder, SportsHub, ToConfirm, VoicesFeed } from "@/components/r2";
import { FormButton } from "@/components/shared/forms/FormsProvider";
import { Head, Section } from "./Bits";
import Icon, { type IconName } from "./icons";
import Reveal from "./Reveal";
import Collapse from "./Collapse";
import Kpis from "./Kpis";
import AdmBand from "./AdmBand";
import SocialTiles from "./SocialTiles";
import ReadMore from "./ReadMore";

/* ------------------------------------------------------------------ welcome */
export function Welcome() {
  const p = leaders.find((l) => l.id === "principal")!;
  const m = img(p.image);
  return (
    <Section id="about" className="d-welcome">
      <Reveal className="d-welcome__photo">
        <div className="d-polaroid">
          <div className="d-polaroid__img" data-img-slot="d-principal-portrait">
            <Image src={m.src} alt={`${p.name}, ${p.role}`} fill sizes="(max-width: 899px) 70vw, 380px" style={{ objectPosition: "50% 22%" }} />
          </div>
          <p>{p.name}<br /><small>{p.role}</small></p>
          <ToConfirm status={p.status} label="Portrait to confirm" className="d-polaroid__tag" />
        </div>
      </Reveal>
      <div className="d-welcome__text">
        <Head kicker="A warm welcome" title={<>Welcome to <em>Greenwood Hills</em></>} />
        <Reveal>
          <p className="d-welcome__first">{welcome.note[0]}</p>
          <ReadMore lines={0}>
            {welcome.note.slice(1).map((t) => (
              <p key={t} className="d-welcome__p">{t}</p>
            ))}
          </ReadMore>
          <p className="d-sign">{welcome.signoff}</p>
        </Reveal>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ why greenwood */
export function Why() {
  return (
    <Section id="why" className="d-why">
      <Head kicker="Why Greenwood" title={<>Honest numbers, <em>happy classrooms</em></>} sub="What the school can show you today. Figures marked “to confirm” are being checked with the school." />
      <Kpis />

      <div id="academics" className="d-stages">
        <h3 className="d-h3">Four stages, one school</h3>
        <ul>
          {stages.map((s, i) => {
            const m = img(`d-stage-${s.id}`);
            return (
              <Reveal as="li" key={s.id} delay={i * 70}>
                <div className="d-stage-card" data-img-slot="d-stage-card">
                  <Image src={m.src} alt={m.alt} fill sizes="(max-width: 899px) 46vw, (max-width: 2200px) 24vw, 528px" />
                  <div>
                    <small>{s.grades}</small>
                    <b>{s.name}</b>
                    <span>{s.title}</span>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ admissions */
export function AdmissionsBand() {
  return (
    <Section id="admissions" className="d-adm">
      <Head kicker={`Admissions ${school.admissionsOpen}`} title={<>Find your class, <em>then your first step</em></>} sub="Enter your child's date of birth. The office takes it from there." />
      <AdmBand />
    </Section>
  );
}

/* ------------------------------------------------------------------ sports */
export function SportsBand() {
  const a = img("sportsday-tent");
  const b = img("sport-cricket");
  const c = img("sport-torchrun");
  return (
    <section id="sports" className="d-sports" data-img-slot="d-sports-band-bg" data-generated="true" aria-label="Sports">
      <SlotImage slot="d-sports-band-bg" fill sizes="(max-width: 767px) 1800px, 100vw" loading="lazy" className="slot-art" />
      <div className="d-wrap d-sports__grid">
        <div className="d-sports__copy">
          <Head tone="light" kicker="Sports at Greenwood" title={<>Every child on <em>the field</em></>} sub={`Cricket on a ${stats.cricket.value.toLocaleString("en-IN")} sq ft ground, basketball, fencing, roller skating and taekwondo, with football, chess and athletics too.`} />
          <Reveal className="d-sports__photos" aria-hidden>
            <div className="d-sp d-sp--a"><Image src={a.src} alt="" fill sizes="(max-width: 767px) 44vw, 260px" /></div>
            <div className="d-sp d-sp--b"><Image src={b.src} alt="" fill sizes="(max-width: 767px) 40vw, 220px" /></div>
            <div className="d-sp d-sp--c"><Image src={c.src} alt="" fill sizes="(max-width: 767px) 44vw, 260px" /></div>
          </Reveal>
          <div className="d-ctas">
            <Link href="/d/sports#enquire" className="d-btn d-btn--cream d-btn--lg">Sports enquiry <Icon name="arrow" size={18} /></Link>
            <Link href="/d/sports" className="d-btn d-btn--ghostlight d-btn--lg">Explore sports</Link>
          </div>
        </div>
        <Reveal className="d-sports__hub" delay={100}>
          <SportsHub compact />
          <div className="d-sports__cup"><HouseBoard compact /></div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ bus */
export function BusBand() {
  const icons: IconName[] = ["gps", "eye", "shield", "bus"];
  return (
    <Section id="bus" className="d-bus">
      <Head kicker="Find my bus" title={<>Pick your locality, <em>see your route</em></>} sub={`${stats.buses.value} buses on routes up to 50 km, with live GPS tracking on every bus.`} />
      <Reveal className="d-bus__finder">
        <RouteFinder compact />
      </Reveal>
      <ul className="d-bus__row">
        {transport.safety.slice(0, 4).map((t, i) => (
          <Reveal as="li" key={t} delay={i * 60}>
            <span><Icon name={icons[i]} size={22} /></span>
            <p>{t}</p>
          </Reveal>
        ))}
        <Reveal as="li" delay={240} className="d-bus__feecard">
          <small>Transport fee</small>
          <b>{transportFacts.fee.value}</b>
          <p><ToConfirm status={transportFacts.fee.status} className="d-tag" /></p>
        </Reveal>
        <Reveal as="li" delay={300} className="d-bus__cta">
          <Link href="/d/transport" className="d-btn d-btn--orange">All routes <Icon name="arrow" size={18} /></Link>
          <p>and how to request a stop</p>
        </Reveal>
      </ul>
    </Section>
  );
}

/* ------------------------------------------------------------------ voices */
export function VoicesBand() {
  return (
    <Section id="voices" className="d-voices">
      <Head kicker="Student voices" title={<>Write a post, <em>win points for your house</em></>} sub="Students write, teachers approve, houses score. Come back to see who is on top." />
      <Reveal className="d-voices__feed"><Collapse max={9999} phoneMax={1100} phone more="Show more posts"><VoicesFeed limit={3} /></Collapse></Reveal>
    </Section>
  );
}

/* ------------------------------------------------------------------ achievements and results */
export function Achievements() {
  const list = achievements.filter((a) => a.image).slice(0, 4);
  const used = new Set(list.map((a) => a.image));
  return (
    <Section id="results" className="d-ach">
      <Head kicker="Results and recognition" title={<>Proud of <em>what they achieve</em></>} sub={`${school.boardExams} results are to come from the school. The recognition below is from the school's own gallery.`} />
      <Reveal className="d-ach__res">
        <Collapse max={560} phoneMax={400} more="Show toppers and more"><ResultsHighlights /></Collapse>
        <Link href="/d/disclosure" className="d-textlink">School information and documents <Icon name="arrow" size={15} /></Link>
      </Reveal>
      <ul className="d-ach__cards">
        {list.map((a, i) => {
          const m = img(a.image!);
          return (
            <Reveal as="li" key={a.title} delay={i * 70}>
              <article className="d-acard">
                <div className="d-acard__img"><Image src={m.src} alt={m.alt} fill sizes="(max-width: 639px) 80vw, (max-width: 1023px) 46vw, 380px" /></div>
                <p>{a.category} · {a.year} <ToConfirm status={a.status} className="d-tag" /></p>
                <h4>{a.title}</h4>
                <span>{a.body}</span>
              </article>
            </Reveal>
          );
        })}
      </ul>

      <div className="d-awards">
        <h3 className="d-h3">Rewards and recognitions</h3>
        <ul>
          {schoolRewards.map((r, i) => {
            const photo = "image" in r && r.image && !used.has(r.image) ? img(r.image) : null;
            if (photo) used.add((r as { image: string }).image);
            const year = r.title.match(/(19|20)\d\d(?:–\d\d)?/)?.[0] ?? r.by.match(/(19|20)\d\d/)?.[0];
            return (
              <Reveal as="li" key={r.title} delay={i * 60}>
                <article className="d-award">
                  <div className={photo ? "d-award__img" : "d-award__img d-award__img--icon"}>
                    {photo ? <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 639px) 70vw, 300px" /> : <Icon name="trophy" size={34} />}
                  </div>
                  <div className="d-award__t">
                    {year && <small>{year}</small>}
                    <b>{r.title}</b>
                    <span>{r.by}</span>
                    <ToConfirm status={r.status} className="d-tag" />
                  </div>
                </article>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ defence */
export function Defence() {
  return (
    <Section id="defence" className="d-def">
      <div className="d-def__grid" data-img-slot="d-defence-bg">
        <div>
          <Head kicker="Moving to Dehradun" title={<>New to <em>Dehradun?</em></>} sub={defence.lead} />
          <Reveal className="d-ctas">
            <Link href="/d/admissions#defence" className="d-btn d-btn--orange d-btn--lg">Talk to the office <Icon name="arrow" size={18} /></Link>
          </Reveal>
        </div>
        <Reveal className="d-def__mod" delay={100}><Collapse max={9999} phoneMax={760} phone more="Show the whole form"><DefenceFamilies compact /></Collapse></Reveal>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ the school day (Greenwood is a day school: no boarding) */
/** Kept under its old name and the #day-boarding anchor so existing links still land here. */
export function DayBoarding() {
  const m = img("day-study");
  return (
    <Section id="day-boarding" className="d-dayb">
      <div className="d-dayb__grid">
        <Reveal className="d-dayb__img" data-img-slot="d-dayboarding-photo">
          <Image src={m.src} alt={m.alt} fill sizes="(max-width: 899px) 103vw, (max-width: 2200px) 49vw, 1078px" />
        </Reveal>
        <div>
          <Head kicker={`The school day · ${dayBoarding.classes}`} title={<>From the first bell <em>to the bus home</em></>} sub={dayBoarding.intro} />
          <Reveal>
            <ReadMore lines={5} className="d-rm--feat">
              <ul className="d-dayb__feat">
                {dayBoarding.features.map((f) => (
                  <li key={f.title}><b>{f.title}</b> {f.body}</li>
                ))}
              </ul>
            </ReadMore>
            <details className="d-dayb__sched">
              <summary>View school timings <Icon name="chevD" size={16} /></summary>
              <ul>
                {dayBoarding.schedule.map((s) => (
                  <li key={s.activity}><span>{s.time}</span>{s.activity}</li>
                ))}
              </ul>
              <p className="d-fine">Attendance is compulsory on 26 January, 15 August and the first and last day of each term.</p>
            </details>
            <div className="d-ctas">
              <FormButton kind="dayboarding" className="d-btn d-btn--orange">Enquire now</FormButton>
              <Link href="/d/transport" className="d-btn d-btn--line">Transport &amp; safety</Link>
              <span className="d-btn d-btn--line is-off" aria-disabled="true">Rules &amp; regulations <ToConfirm label="To come" className="d-tag" /></span>
            </div>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ news */
const NEWS_LINK: Record<string, { href: string; label: string }> = {
  Admissions: { href: "/d/admissions", label: "Admissions" },
  Academics: { href: "/d/disclosure", label: "Documents" },
  Fees: { href: "/d/admissions#fees", label: "See fees" },
};
type NewsItem = { id?: string; title: string; body: string; tag: string; date: string; href?: string | null };
/** `items` come from the CMS (see NoticesLive); without them the static notices are shown. */
export function News({ items: live }: { items?: NewsItem[] }) {
  const items: NewsItem[] = ((live ?? news) as NewsItem[]).filter((n) => n.tag !== "Exams" || !!n.href);
  return (
    <Section id="news" className="d-news">
      <Head kicker="News and notices" title={<>Notices <em>and circulars</em></>} />
      <ul className="d-news__list">
        {items.map((n, i) => {
          const l = n.href ? { href: n.href, label: "Open document" } : NEWS_LINK[n.tag];
          return (
            <Reveal as="li" key={n.id ?? n.title} delay={i * 60}>
              <article>
                <span className="d-news__tag">{n.tag}</span>
                <h3>{n.title}</h3>
                <p>{n.body}</p>
                <small>{n.date}</small>
                {l && <Link href={l.href} className="d-textlink">{l.label} <Icon name="arrow" size={15} /></Link>}
              </article>
            </Reveal>
          );
        })}
      </ul>
    </Section>
  );
}

/* ------------------------------------------------------------------ ask + follow */
export function Ask() {
  return (
    <Section id="ask" className="d-ask d-ask--bar">
      <Reveal>
        <h2 className="d-ask__h">Quick answers, <em>no waiting</em></h2>
        <AskUA variant="bar" />
      </Reveal>
    </Section>
  );
}

export function Follow() {
  return (
    <Section id="follow" className="d-follow">
      <Head kicker="Stay connected" title={<>Follow <em>us</em></>} />
      <SocialTiles />
    </Section>
  );
}
