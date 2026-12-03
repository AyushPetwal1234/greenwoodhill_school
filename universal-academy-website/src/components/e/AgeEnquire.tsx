"use client";

import { useState } from "react";
import { AgeFinder, EnquiryForm } from "@/components/r2";
import { IArrow } from "./icons";

/**
 * Class finder with the enquiry opening inline, across the full width of whatever holds it, so no column is left empty.
 * The shared AgeFinder calls onEnquire when it has a class; a button of our own does the same before it has landed.
 */
export default function AgeEnquire({ compact, aside }: { compact?: boolean; aside?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const finder = (
    <>
      <AgeFinder compact={compact} onEnquire={() => setOpen(true)} />
      {!open && (
        <button type="button" className="e-btn e-btn--soft ageq__btn" onClick={() => setOpen(true)}>
          Enquire for this class <IArrow size={16} />
        </button>
      )}
    </>
  );
  const form = open && (
    <div className="ageq__form">
      <EnquiryForm kind="admission" layout="inline" autoFocus />
    </div>
  );
  if (aside)
    return (
      <div className="ageq ageq--split">
        <div className="two">
          <div>{finder}</div>
          {aside}
        </div>
        {form}
      </div>
    );
  return (
    <div className="ageq">
      {finder}
      {form}
    </div>
  );
}
