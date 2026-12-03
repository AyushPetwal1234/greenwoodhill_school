import CmsLive from "@/components/cms/CmsLive";
import { RouteFinder, ToConfirm } from "@/components/r2";
import Shell from "@/components/e/Chrome";
import FormSplit from "@/components/e/FormSplit";
import Reveal from "@/components/e/Reveal";
import { SectionHead } from "@/components/e/Sections";
import { SubHero } from "@/components/e/SubParts";
import { IShield } from "@/components/e/icons";
import { transportFacts } from "@/content/r2/transport";

export const metadata = { title: "Transport · Greenwood Hills School · Dehradun" };

export default function Page() {
  return (
    <CmsLive>
    <Shell>
      <SubHero image="campus-main" slot="e-transport-hero" crumb="Transport" kicker="School buses" title="Find your bus, stop by stop." lede={transportFacts.intro}>
        <a href="#routes" className="e-btn e-btn--orange">Find my route</a>
        <a href="#request" className="e-btn e-btn--glass">Request a stop</a>
      </SubHero>
      <Reveal>
        <section id="routes" className="e-wrap"><RouteFinder /></section>
        <section className="e-wrap" aria-labelledby="fee-h">
          <div className="two two--info">
            <div className="card card--o feeCard" data-r>
              <p className="e-label" id="fee-h">Transport fee</p>
              <p className="feeCard__n">{transportFacts.fee.value}</p>
              <p>{transportFacts.fee.note} <ToConfirm status={transportFacts.fee.status} /></p>
              <a className="e-btn e-btn--orange feeCard__btn" href="#request">Request a stop</a>
            </div>
            <div className="panel" data-r>
              <h3>Transport and safety</h3>
              <ul className="safety safety--in">
                {transportFacts.safety.map((s) => (
                  <li key={s.text}><IShield size={22} />{s.text}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
        <section className="e-wrap" aria-labelledby="how-h">
          <SectionHead kicker="How to" title="Request a stop" id="how-h" />
          <ol className="steps bal" data-n="3">
            <li data-r><b>Send your address</b><p>Tell us your locality in the form below.</p></li>
            <li data-r><b>The school checks the routes</b><p>The school matches you to the nearest route and stop.</p></li>
            <li data-r><b>You get a call</b><p>Pick-up time and stop are confirmed by phone. <ToConfirm status="to-confirm" /></p></li>
          </ol>
        </section>
        <FormSplit id="request" kind="transport" photo="campus-grounds" kicker="Request a stop" title="Ask for a pick-up point" lede="Send your locality and the office finds the nearest route." />
        <p className="e-wrap demo-note">Demo · sample data. Routes shown are samples, not the school&apos;s real routes.</p>
      </Reveal>
    </Shell>
    </CmsLive>
  );
}
