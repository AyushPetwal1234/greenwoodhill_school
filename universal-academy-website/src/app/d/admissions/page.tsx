import type { Metadata } from "next";
import CmsLive from "@/components/cms/CmsLive";
import Link from "next/link";
import Image from "next/image";
import { AskUA, DefenceFamilies, EnquiryForm, ToConfirm } from "@/components/r2";
import { defence } from "@/content/r2/defence";
import { admissionFacts, documents, fees, steps } from "@/content/r2/admissions";
import { school, type Status } from "@/content/school";
import { img } from "@/content/media";
import { FormButton } from "@/components/shared/forms/FormsProvider";
import { Shell } from "@/components/d/Chrome";
import { DemoNote, Head, Section } from "@/components/d/Bits";
import { Check, ContactPanel, PageHero } from "@/components/d/PageParts";
import ClassFinder from "@/components/d/ClassFinder";
import Reveal from "@/components/d/Reveal";
import Icon from "@/components/d/icons";

export const metadata: Metadata = { title: `Admissions ${school.admissionsOpen} · Green Days` };

/**
 * Greenwood has not published a fee card, so no figure is printed for registration, admission or caution money. The
 * rules (1 April, 10% revision, non-refundable, 90 days' notice) are from its Rules & Regulations page; the range is a
 * directory estimate and stays "to confirm".
 */
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const FEES: { l: string; v: string; s: string; status?: Status }[] = [
  { l: "Annual fee", v: `${inr(fees.annualEstimate.low)}+`, s: `Up to ${inr(fees.annualEstimate.high)} a year by class: a directory estimate`, status: fees.annualEstimate.status },
  { l: "Registration and admission", v: "On request", s: fees.display.admission, status: fees.status },
  { l: "Fees apply from", v: "1 April", s: "Revised by 10% each year; 90 days' notice to withdraw" },
];

export default function Page() {
  const visit = img("campus-grounds");
  return (
    <CmsLive>
    <Shell>
      <PageHero
        crumb="Admissions"
        kicker={`Admissions ${school.admissionsOpen}`}
        title={<>Start with your child&rsquo;s <em>date of birth</em></>}
        lead={`${school.grades}. Tell us the date of birth and we tell you the class. Then the office walks you through every step.`}
        photos={["kg-hands", "class-primary", "campus-main"]}
      >
        <FormButton kind="admission" className="d-btn d-btn--orange d-btn--lg">Apply {school.admissionsOpen} <Icon name="arrow" size={18} /></FormButton>
        <Link href="#visit" className="d-btn d-btn--line d-btn--lg">Book a visit</Link>
      </PageHero>

      <Section id="class" className="d-adm2">
        <div className="d-adm2__grid">
          <Reveal><ClassFinder /></Reveal>
          <Reveal className="d-adm2__side" delay={100}>
            <h3 className="d-h3">How we decide</h3>
            <p>{admissionFacts.criteria.text}</p>
            <h3 className="d-h3">When to apply</h3>
            <p>{admissionFacts.open.text}</p>
            <p className="d-fine">{admissionFacts.forms.text}</p>
            <div className="d-ctas"><FormButton kind="admission" className="d-btn d-btn--orange">Apply {school.admissionsOpen}</FormButton><FormButton kind="visit" className="d-btn d-btn--line">Book a visit</FormButton></div>
          </Reveal>
        </div>
      </Section>

      <Section id="steps" className="d-steps-sec">
        <Head kicker="How it works" title={<>Five steps, <em>one office to ask</em></>} />
        <ol className="d-roadmap">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.id} delay={i * 70}>
              <span>{i + 1}</span>
              <b>{s.title}</b>
              <p>{s.body}</p>
              {s.status !== "real" && <ToConfirm status={s.status} className="d-tag" />}
            </Reveal>
          ))}
        </ol>
      </Section>

      <Section id="documents" className="d-docs">
        <Head kicker="Bring with you" title={<>The papers <em>checklist</em></>} sub="Photocopies, with originals for verification." />
        <Reveal>
          <ul className="d-checks d-checks--2">
            {documents.map((d) => (
              <Check key={d.id} status={d.status}>
                <b>{d.text}</b>
                {d.note && <small>{d.note}</small>}
              </Check>
            ))}
          </ul>
        </Reveal>
      </Section>

      <Section id="fees" className="d-fees">
        <Head kicker="Fees" title={<>What you pay <em>and when</em></>} sub="The school has not published its fee card yet. The class-wise fees come from the office." />
        <ul className="d-feecards">
          {FEES.map((f, i) => (
            <Reveal as="li" key={f.l} delay={i * 80}>
              <small>{f.l}</small>
              <b>{f.v}</b>
              <span>{f.s} {f.status && <ToConfirm status={f.status} className="d-tag" />}</span>
            </Reveal>
          ))}
        </ul>
        <Reveal>
          <ul className="d-checks d-checks--2 d-fees__rules">
            {fees.rules.map((r) => <Check key={r} status="real">{r}</Check>)}
          </ul>
        </Reveal>
        <div className="d-ctas">
          <Link href="#enquire" className="d-btn d-btn--line">Ask for the class-wise fee card <Icon name="arrow" size={18} /></Link>
          <Link href="/d/transport" className="d-btn d-btn--line">Transport fee</Link>
        </div>
        <p className="d-fine">Transport fees depend on the route and are confirmed by the school.</p>
      </Section>

      <Section id="defence" className="d-def">
        <div className="d-def__grid">
          <div>
            <Head kicker="Moving to Dehradun" title={<>New to <em>Dehradun?</em></>} sub={defence.lead} />
            <ul className="d-deflist">
              {defence.points.filter((p) => p.id !== "near" && p.id !== "board").slice(0, 3).map((p) => (
                <li key={p.id}>{p.title} <ToConfirm status={p.status} className="d-tag" /></li>
              ))}
            </ul>
          </div>
          <Reveal className="d-def__mod" delay={100}>
            <DefenceFamilies compact />
          </Reveal>
        </div>
      </Section>

      <Section id="enquire" className="d-enq">
        <div className="d-split d-split--form d-split--top">
          <div>
            <Head kicker="Enquire" title={<>Tell us about <em>your child</em></>} sub="The office replies by phone or WhatsApp. No payment, no commitment." />
          </div>
            <Reveal><ContactPanel what={["Your name and phone number", "Your child's date of birth or class", "Whether you need school transport", "A good time for the office to call"]} /></Reveal>
        </div>
        <Reveal className="d-enq2__form"><EnquiryForm kind="admission" layout="inline" /></Reveal>
      </Section>

      <Section id="visit" className="d-visit">
        <div className="d-split d-split--form d-split--top">
          <div>
            <Head kicker="See it first" title={<>Book a <em>campus visit</em></>} sub="Walk through the classrooms, labs and field with a member of the team." />
          </div>
          <Reveal className="d-visit__img"><Image src={visit.src} alt={visit.alt} fill sizes="(max-width: 899px) 92vw, 60vw" /></Reveal>
        </div>
        <Reveal className="d-enq2__form"><EnquiryForm kind="visit" layout="inline" /></Reveal>
      </Section>

      <Section id="faq" className="d-ask d-ask--bar">
        <Reveal>
          <h2 className="d-ask__h">Common questions, <em>quick answers</em></h2>
          <AskUA variant="bar" />
        </Reveal>
      </Section>
      <div className="d-wrap"><DemoNote /></div>
    </Shell>
    </CmsLive>
  );
}
