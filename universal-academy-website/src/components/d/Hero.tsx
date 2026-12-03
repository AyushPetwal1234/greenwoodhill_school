"use client";

import SlotImage, { SlotStyleVisit } from "@/components/r2/SlotImage";
import { school } from "@/content/school";
import { useForms } from "@/components/shared/forms/FormsProvider";
import "./hero-art.css";
import DayStage from "./day/DayStage";
import Icon from "./icons";

/**
 * "A day at Greenwood". One headline, one quiet line, one primary action and one secondary; the 3D campus lives
 * through a school day behind them and a time scrubber moves it (see ./day).
 */
export default function Hero() {
  const forms = useForms();
  return (
    <section className="dy-hero" data-img-slot="d-hero-bg" data-generated="true" aria-label={school.fullName}>
      <SlotStyleVisit />
      <div className="dy-copy">
        <SlotImage slot="d-hero-bg" fill sizes="(min-width: 1024px) 70vw, 100vw" loading="eager" className="dy-hills" />
        <div className="d-wrap">
          <h1 className="d-h1">
            <span className="d-line"><span className="d-line__in" style={{ ["--n" as string]: 1 }}>A foundation for learning.</span></span>{" "}
            <span className="d-line"><span className="d-line__in" style={{ ["--n" as string]: 2 }}><em>A future of possibilities.</em></span></span>
          </h1>
          <p className="d-lead d-in" style={{ ["--n" as string]: 3 }}>{school.board} ({school.boardExams}) · {school.gradesShort} · Since {school.founded.year}</p>
          <div className="d-ctas d-in" style={{ ["--n" as string]: 4 }}>
            <button type="button" className="d-btn d-btn--orange d-btn--lg" aria-haspopup="dialog" onClick={() => forms.open("admission")}>
              Apply {school.admissionsOpen} <Icon name="arrow" size={18} />
            </button>
            <button type="button" className="d-btn d-btn--quiet d-btn--lg" aria-haspopup="dialog" onClick={() => forms.open("visit")}>
              Book a visit
            </button>
          </div>
        </div>
      </div>
      <DayStage />
    </section>
  );
}
