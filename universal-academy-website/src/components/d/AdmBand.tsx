"use client";

import Link from "next/link";
import { fees, steps } from "@/content/r2/admissions";
import ToConfirm from "@/components/r2/ToConfirm";
import { school } from "@/content/school";
import { FormButton } from "@/components/shared/forms/FormsProvider";
import ClassFinder from "./ClassFinder";
import Reveal from "./Reveal";
import Steps from "./Steps";
import Icon from "./icons";

/** Find your class and the five steps. "Start enquiry" opens the admission form in a modal, with class and date of birth filled in. */
export default function AdmBand() {
  return (
    <>
      <div className="d-adm__grid">
        <Reveal className="d-adm__finder">
          <ClassFinder compact />
        </Reveal>
        <Reveal className="d-adm__steps" delay={100}>
          <Steps items={steps} />
          <p className="d-adm__fee">
            Fees apply from 1 April · About ₹{fees.annualEstimate.low.toLocaleString("en-IN")} – ₹{fees.annualEstimate.high.toLocaleString("en-IN")} a year by class (a directory estimate) <ToConfirm status={fees.annualEstimate.status} className="d-tag" />
          </p>
          <div className="d-ctas">
            <FormButton kind="admission" className="d-btn d-btn--orange d-btn--lg">Apply {school.admissionsOpen} <Icon name="arrow" size={18} /></FormButton>
            <Link href="/d/admissions" className="d-btn d-btn--line d-btn--lg">All admission details</Link>
          </div>
        </Reveal>
      </div>
    </>
  );
}
