import type { Metadata } from "next";
import CmsLive from "@/components/cms/CmsLive";
import { EnquiryForm, RouteFinder, ToConfirm } from "@/components/r2";
import { transportFacts } from "@/content/r2/transport";
import { Shell } from "@/components/d/Chrome";
import { DemoNote, Head, Section } from "@/components/d/Bits";
import { ContactPanel, PageHero } from "@/components/d/PageParts";
import Reveal from "@/components/d/Reveal";
import Icon, { type IconName } from "@/components/d/icons";

export const metadata: Metadata = { title: "Transport · Greenwood Hills School · Dehradun" };

const ICONS: IconName[] = ["gps", "shield", "eye", "bus", "list", "clock"];

export default function Page() {
  return (
    <CmsLive>
    <Shell>
      <PageHero
        tone="green"
        crumb="Transport"
        kicker="Find my bus"
        title={<>Your child&rsquo;s ride, <em>mapped</em></>}
        lead={transportFacts.intro}
        photos={["campus-main", "students-line"]}
      >
        <a href="#routes" className="d-btn d-btn--orange d-btn--lg">Find my route</a>
        <a href="#request" className="d-btn d-btn--line d-btn--lg">Request a stop</a>
      </PageHero>

      <Section id="routes" className="d-routes">
        <Head kicker="Routes" title={<>Type your area, <em>watch the bus go</em></>} sub="Pick a stop to see which route serves it, the morning pickup window and the time to school. The routes are samples until the school publishes its own." />
        <Reveal><RouteFinder /></Reveal>
      </Section>

      <Section id="safety" className="d-safety">
        <Head kicker="Safe on the road" title={<>From the bus <em>to the gate</em></>} />
        <ul className="d-safelist">
          {transportFacts.safety.map((s, i) => (
            <Reveal as="li" key={s.text} delay={i * 60}>
              <span><Icon name={ICONS[i % ICONS.length]} size={24} /></span>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section id="fee" className="d-tfee">
        <Head kicker="Fee and rules" title={<>Fees <em>on request</em></>} />
        <div className="d-twocol">
          <Reveal className="d-bigfee">
            <small>Transport fee</small>
            <b>{transportFacts.fee.value}</b>
            <p>{transportFacts.fee.note} <ToConfirm status={transportFacts.fee.status} className="d-tag" /></p>
          </Reveal>
          <Reveal className="d-rules" delay={80}>
            <small>How it runs</small>
            <p>{transportFacts.optional.text}</p>
            <p>{transportFacts.current.text} <ToConfirm status={transportFacts.current.status} className="d-tag" /></p>
          </Reveal>
        </div>
      </Section>

      <Section id="request" className="d-enq">
        <Head kicker="Request a stop" title={<>Not on a route? <em>Ask for one</em></>} />
        <div className="d-split d-split--form d-split--top">
          <div>
            <ol className="d-vsteps">
              {[
                { t: "Check the map", s: "Look for the locality nearest to your home." },
                { t: "Send the request", s: "Tell us the area and the class. The school replies." },
                { t: "Confirmation", s: "The school confirms the route, pickup time and fee for your stop." },
              ].map((x, n) => (
                <li key={x.t}><span>{n + 1}</span><div><b>{x.t}</b><p>{x.s}</p></div></li>
              ))}
            </ol>
          </div>
            <Reveal><ContactPanel /></Reveal>
        </div>
        <Reveal className="d-enq2__form"><EnquiryForm kind="transport" layout="inline" /></Reveal>
      </Section>
      <div className="d-wrap"><DemoNote /></div>
    </Shell>
    </CmsLive>
  );
}
