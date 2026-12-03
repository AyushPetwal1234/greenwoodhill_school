"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { dayBoarding, transport } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { ArtsArt, CareArt, Icon, Label, MealsArt, Photo, SafetyArt, SportArt, StudyArt, TransportArt } from "./ui";

/** One illustrated family for every feature card: a mix of photos and drawings in one grid looked uneven,
    so every card is line-art. Greenwood is a day school (no boarding of any kind, no hostel); these cards describe
    the school day: timings, transport, safety and activities, as `dayBoarding` in school.ts lists them. */
const ART = { study: StudyArt, meals: MealsArt, sport: SportArt, arts: ArtsArt, care: CareArt, transport: TransportArt, safety: SafetyArt };
type ArtKey = keyof typeof ART;
/** Art and icon for a card, matched on its title and text so the content can change without touching this file. */
const MATCH: [RegExp, ArtKey, string][] = [
  [/bus|transport|route|gps/i, "transport", "bus"],
  [/cctv|safe|secur|gate|guard/i, "safety", "lock"],
  [/music|dance|arts?\b|craft|debate|drama|theatre/i, "arts", "music"],
  [/sport|activit|club|cricket|basket|fenc|skat|taekwondo|football|athlet|chess/i, "sport", "ball"],
  [/timing|hours|summer|winter|clock|schedule|attendance/i, "care", "calendar"],
  [/study|class|learn|academ|homework|library/i, "study", "book"],
  [/meal|lunch|food|cafeteria|tiffin/i, "meals", "meal"],
  [/parent|ptm|care|supervis/i, "care", "eye"],
];
const ORDER: ArtKey[] = ["care", "transport", "safety", "sport", "arts", "study"];
const featFor = (f: { title: string; body: string }, i: number) => {
  const m = MATCH.find(([re]) => re.test(f.title)) ?? MATCH.find(([re]) => re.test(f.body));
  return m ? { art: m[1], icon: m[2] } : { art: ORDER[i % ORDER.length], icon: "star" };
};

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
const BTN_ICON = ["sun", "doc", "download", "arrow"];
/** Times the school has not confirmed yet show as a dashed "TBC" pill. */
const isTbc = (t: string) => /tbc|to confirm|—/i.test(t);

/** The school day: a formal timetable, refined feature grid and the actions (the last opens the enquiry form). */
export default function DayBoarding() {
  const root = useRef<HTMLElement>(null);
  const forms = useForms();
  const [bus, setBus] = useState(false);
  const anyTbc = dayBoarding.schedule.some((s) => isTbc(s.time));
  /** The first transport card carries the "Bus safety & fees" expander. */
  const busCard = dayBoarding.features.findIndex((f, i) => featFor(f, i).art === "transport");
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 70%", once: true }, defaults: { ease: "expo.out" } });
      tl.from(q(".c-db__head > *"), { y: 30, autoAlpha: 0, duration: 1.2, stagger: 0.08 }, 0)
        .from(q(".c-db__photo"), { clipPath: "inset(0 0 100% 0)", duration: 1.6, ease: "expo.inOut" }, 0.1)
        .from(q(".c-tt tr"), { autoAlpha: 0, x: -20, duration: 1, stagger: 0.07 }, 0.4);
    },
    { scope: root },
  );

  return (
    <section ref={root} id="day-boarding" className="c-db c-tone--ivory" aria-label="The school day">
      <div className="c-db__top">
        <div className="c-db__head">
          <Label hi="दिनचर्या" en={`The school day · ${dayBoarding.classes}`} tone="ink" />
          <h2 className="c-h2">
            The day, <em>well kept</em>
          </h2>
          <p className="c-db__intro">{dayBoarding.intro}</p>
          <div className="c-db__btns">
            {dayBoarding.buttons.map((b, i) =>
              i === dayBoarding.buttons.length - 1 ? (
                <button key={b} type="button" className="c-btn c-btn--ink" aria-haspopup="dialog" onClick={() => forms.open("dayboarding")}>
                  {b} <Icon name={BTN_ICON[BTN_ICON.length - 1]} size={16} />
                </button>
              ) : (
                <a key={b} href="#day-boarding" className="c-btn c-btn--inkline">
                  {b} <Icon name={BTN_ICON[i % (BTN_ICON.length - 1)]} size={16} />
                </a>
              ),
            )}
          </div>
        </div>
        <div className="c-db__sheet">
          <div className="c-db__photo">
            <Photo k="student-bag" sizes="(min-width:1024px) 22vw, 50vw" style={{ objectPosition: "50% 30%" }} />
          </div>
          <table className="c-tt">
            <caption>
              School timings{anyTbc && (
                <>
                  &nbsp;&nbsp; <Placeholder status="placeholder" label="Timings TBC" />
                </>
              )}
            </caption>
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Activity</th>
              </tr>
            </thead>
            <tbody>
              {dayBoarding.schedule.map((s, i) => (
                <tr key={`${s.time}-${s.activity}-${i}`}>
                  <td>
                    <span className="c-tt__n">{ROMAN[i]}</span>
                    {isTbc(s.time) ? (
                      <span className="c-tt__tbc">TBC</span>
                    ) : (
                      <span className="c-tt__time" style={{ font: "500 15px/1.2 var(--f-label)", letterSpacing: "0.02em" }}>
                        {s.time}
                      </span>
                    )}
                  </td>
                  <td>{s.activity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ul className="c-db__feats">
        {dayBoarding.features.map((f, i) => {
          const d = featFor(f, i);
          return (
            <li key={`${f.title}-${i}`} className="c-dbc" data-reveal>
              <div className="c-dbc__media">
                {(() => {
                  const Art = ART[d.art];
                  return <Art />;
                })()}
              </div>
              <span className="c-dbc__shade" aria-hidden />
              <span className="c-dbc__n" aria-hidden>
                {ROMAN[i]}
              </span>
              <span className="c-dbc__icon" aria-hidden>
                <Icon name={d.icon} size={18} />
              </span>
              <div className="c-dbc__text">
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
              {i === busCard && (
                <button
                  type="button"
                  className="c-dbc__more"
                  aria-expanded={bus}
                  aria-controls="c-bus"
                  data-cursor={bus ? "Close" : "Open"}
                  onClick={() => {
                    setBus((v) => !v);
                    if (!bus) window.setTimeout(() => document.getElementById("c-bus")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
                  }}
                >
                  <span className="c-dbc__pill">
                    Bus safety & fees <span aria-hidden>{bus ? "−" : "+"}</span>
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <div id="c-bus" className={`c-bus ${bus ? "is-open" : ""}`} role="region" aria-label="School transport: safety and fees" inert={!bus}>
        <div className="c-bus__inner">
          <div className="c-bus__head">
            <span className="c-bus__icon" aria-hidden>
              <Icon name="bus" size={22} />
            </span>
            <div>
              <h3 className="c-bus__title">
                School <em>transport</em>
              </h3>
              <p className="c-bus__intro">{transport.intro}</p>
            </div>
            <div className="c-bus__fee">
              <span className="c-bus__fee-label">Transport fee</span>
              <strong>{transport.fee}</strong>
              <span className="c-bus__fee-note">{transport.feeNote}</span>
              <Placeholder status={transport.feeStatus} />
            </div>
          </div>
          <ul className="c-bus__list">
            {transport.safety.map((t) => (
              <li key={t}>
                <Icon name="shield" size={18} />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="c-textbtn" onClick={() => setBus(false)}>
            Close <Icon name="close" size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
