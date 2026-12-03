"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { facilities, stats } from "@/content/school";
import { Icon, Label, Photo, hasPhoto } from "./ui";

/** An icon for each facility, matched on its name so the list can change without touching this file. */
const ICON_BY_WORD: [RegExp, string][] = [
  [/computer|ict|digital/i, "monitor"],
  [/lab|science|physics|chem|bio/i, "flask"],
  [/library|book|reading/i, "book"],
  [/class ?room|academic/i, "cap"],
  [/cricket|basket|sport|field|ground|court|fenc|skat|taekwondo|football|athlet/i, "ball"],
  [/stage|audit|music|dance|art|activity/i, "music"],
  [/kinder|early|play ?group|nursery/i, "heart"],
  [/bus|transport/i, "bus"],
  [/cctv|safe|secur|gate/i, "shield"],
];
const iconFor = (name: string) => ICON_BY_WORD.find(([re]) => re.test(name))?.[1] ?? "star";

/** Campus & facilities: an image-led bento, photos drifting inside their frames as you scroll. */
export default function Facilities() {
  const root = useRef<HTMLElement>(null);
  const campus = stats.campus as { value: number | string; unit?: string };
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.utils.toArray<HTMLElement>(".c-fac__img", root.current).forEach((el, i) => {
        gsap.fromTo(el, { yPercent: -8 - (i % 3) * 2 }, { yPercent: 8 + (i % 3) * 2, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
      });
    },
    { scope: root },
  );
  return (
    <section ref={root} id="campus-facilities" className="c-facs c-tone--night" aria-label="Campus and facilities">
      <div className="c-facs__head">
        <Label hi="परिसर" en="Campus & facilities" />
        <h2 className="c-h2">
          Built for <em>curiosity</em>
        </h2>
        <ul className="c-facs__stats">
          <li>
            <strong>{stats.classrooms.value}</strong> classrooms
          </li>
          <li>
            <strong>{stats.labs.value}</strong> labs
          </li>
          <li>
            <strong>{typeof campus.value === "number" ? campus.value.toLocaleString("en-IN") : campus.value}</strong> {campus.unit ? `${campus.unit} ` : ""}campus
          </li>
        </ul>
      </div>
      <ul className="c-facs__grid">
        {facilities.map((f, i) => (
          <li key={f.name} className={`c-fac c-fac--${i}`} data-reveal>
            <div className="c-fac__img">
              <Photo k={hasPhoto(f.image) ? f.image : "campus-main"} sizes="(min-width:1024px) 30vw, 90vw" />
            </div>
            <span className="c-fac__shade" aria-hidden />
            <span className="c-fac__icon" aria-hidden>
              <Icon name={iconFor(f.name)} size={18} />
            </span>
            <div className="c-fac__text">
              <h3>{f.name}</h3>
              <p>{f.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
