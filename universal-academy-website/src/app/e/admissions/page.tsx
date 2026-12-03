import CmsLive from "@/components/cms/CmsLive";
import Image from "next/image";
import { AskUA, DefenceFamilies, ToConfirm } from "@/components/r2";
import Shell from "@/components/e/Chrome";
import AgeEnquire from "@/components/e/AgeEnquire";
import FormSplit from "@/components/e/FormSplit";
import Reveal from "@/components/e/Reveal";
import { SectionHead } from "@/components/e/Sections";
import { SubHero } from "@/components/e/SubParts";
import { ICheck } from "@/components/e/icons";
import { admissionFacts, documents, fees, steps } from "@/content/r2/admissions";
import { img } from "@/content/media";
import { school } from "@/content/school";

export const metadata = { title: `Admissions ${school.admissionsOpen} · ${school.fullName}` };

export default function Page() {
  const m = img("e-adm-classroom");
  return (
    <CmsLive>
    <Shell>
      <SubHero image="film-campus-2" slot="e-adm-hero" crumb="Admissions" kicker={`Admissions ${school.admissionsOpen}`} title={`Admissions are open, ${school.grades}.`} lede={admissionFacts.open.text}>
        <a href="#enquire" className="e-btn e-btn--orange">Start an enquiry</a>
        <a href="#visit" className="e-btn e-btn--glass">Book a visit</a>
      </SubHero>
      <Reveal>
        <section className="e-wrap" aria-labelledby="ov-h">
          <SectionHead kicker="In short" title="What to know before you apply" id="ov-h" />
          <div className="sec-grid sec-grid--3">
            <div className="card card--tint" data-r><h3>Interaction and assessment</h3><p>{admissionFacts.criteria.text}</p><ToConfirm status={admissionFacts.criteria.status} /></div>
            <div className="card" data-r><h3>Forms and documents</h3><p>{admissionFacts.forms.text} Admission stays provisional until the transfer certificate and latest report reach the school, within one month.</p><ToConfirm status={admissionFacts.forms.status} /></div>
            <div className="card card--o" data-r>
              <h3>Fees, {admissionFacts.session}</h3>
              <p>Fee card: {fees.display.admission.toLowerCase()} <ToConfirm status={fees.status} />. Directories estimate {fees.annualEstimate.text.replace(/ \(.*\)$/, "")}, by class <ToConfirm status={fees.annualEstimate.status} label="estimate, to confirm" />. Fees apply from 1 April and are not refundable.</p>
            </div>
          </div>
        </section>

        <section id="age" className="e-wrap" aria-label="Class finder">
          <AgeEnquire aside={(
            <div className="feat__c feat__c--fill" data-r>
              <Image src={m.src} alt={m.alt} fill sizes="(max-width: 767px) 640px, 54vw" data-img-slot="e-adm-kids" />
              <div><b>{school.gradesShort}, one campus</b><p>Children can join in Playgroup and stay through to their ISC examinations in Class XII.</p></div>
            </div>
          )} />
        </section>

        <section className="e-wrap" aria-labelledby="st-h">
          <SectionHead kicker="Step by step" title="How admission works" id="st-h" />
          <ol className="steps bal" data-n={steps.length}>
            {steps.map((s) => (
              <li key={s.id} data-r><b>{s.title}</b><p>{s.body}</p><ToConfirm status={s.status} /></li>
            ))}
          </ol>
        </section>

        <section className="e-wrap" aria-labelledby="doc-h">
          <SectionHead kicker="Checklist" title="Documents to bring" id="doc-h" />
          <ul className="checks bal" data-n={documents.length}>
            {documents.map((d) => (
              <li key={d.id} data-r><ICheck size={20} /><span>{d.text}{d.note && <small>{d.note}</small>}<ToConfirm status={d.status} /></span></li>
            ))}
          </ul>
        </section>

        <section id="faq" className="e-wrap" aria-label="Parent FAQs"><AskUA /></section>

        <FormSplit id="enquire" kind="admission" photo="kg-smile" kicker="Enquire" title="Tell us about your child" lede="Send your details and the admissions office calls you back." />

        <FormSplit id="visit" kind="visit" photo="film-campus-2" kicker="Come and see" title="Book a campus visit" lede="Walk the campus, see the labs, meet the team." />

        <section id="service" className="e-wrap" aria-label="Service families"><DefenceFamilies compact /></section>
        <p className="e-wrap demo-note">Demo · sample data. Items marked to confirm are awaiting the school.</p>
      </Reveal>
    </Shell>
    </CmsLive>
  );
}
