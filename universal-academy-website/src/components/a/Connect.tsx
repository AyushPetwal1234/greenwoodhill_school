"use client";

import Image from "next/image";
import { useRef } from "react";
import { school } from "@/content/school";
import { img } from "@/content/media";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import Ambient from "./Ambient";
import Placeholder from "@/components/shared/Placeholder";
import Icon from "./Icons";
import { Btn, Label, Statement, useRise } from "./ui";
import { alumniHref } from "@/lib/concept";

/** Admissions call-to-action band + Follow us. */
export default function Connect() {
  const ref = useRef<HTMLElement>(null);
  const forms = useForms();
  const photo = img("campus-sprint");
  useRise(ref);
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(".a-adm__photo", { yPercent: -10 }, { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".a-adm", start: "top bottom", end: "bottom top", scrub: true } });
    },
    { scope: ref },
  );
  return (
    <section ref={ref} className="a-connect a-has-amb" data-a-theme="dark">
      <Ambient tone="dark" sweep />
      <div className="a-adm__bg" aria-hidden>
        <div className="a-adm__photo">
          <Image src={photo.src} alt="" fill sizes="(max-width: 1023px) 100vw, 60vw" />
        </div>
      </div>
      <div id="admissions" className="a-wrap a-adm">
        <Label n="13" tone="light">
          Admissions {school.admissionsOpen} · {school.grades}
        </Label>
        <Statement text="Come and see the valley for yourself." em={[5, 6]} tone="light" as="h2" className="a-adm__st" />
        <div className="a-adm__row" data-rise>
          <Btn variant="primary" onClick={() => forms.open("admission")}>
            Apply for {school.admissionsOpen}
          </Btn>
          <Btn variant="light" onClick={() => forms.open("visit")} icon="arrowUR">
            Book a visit
          </Btn>
          <Btn variant="light" onClick={() => forms.open("contact")} icon="mail">
            Send an enquiry
          </Btn>
        </div>
        <p className="a-adm__tel" data-rise>
          Or call the office <a href={`tel:${school.phones[0].replace(/\s/g, "")}`}>{school.phones[0]}</a>
        </p>
      </div>

      <div id="alumni" className="a-wrap a-follow">
        <div className="a-follow__head" data-rise>
          <div>
            <p className="a-mono">Stay connected</p>
            <h2 className="a-follow__h">
              Follow the school, <em>families and alumni.</em>
            </h2>
          </div>
          <div className="a-follow__forms">
            <Btn variant="light" href={alumniHref("a", "/alumni/login?join=1")} icon="cap">
              Alumni registration
            </Btn>
            <Btn variant="light" onClick={() => forms.open("career")} icon="arrowUR">
              Teach with us · Current openings
            </Btn>
          </div>
        </div>
        <ul className="a-follow__list">
          {school.social.map((s) => {
            const inner = (
              <>
                <span className="a-follow__i">
                  <Icon name={s.name.toLowerCase()} size={22} />
                </span>
                <span className="a-follow__t">
                  <b>{s.name}</b>
                  <small>{s.handle}</small>
                </span>
                {"status" in s && s.status ? <Placeholder status={s.status} /> : <Icon name="arrowUR" size={18} className="a-follow__go" />}
              </>
            );
            return (
              <li key={s.name} data-rise>
                {s.href ? (
                  <a className="a-follow__a" href={s.href} target="_blank" rel="noreferrer">
                    {inner}
                  </a>
                ) : (
                  <span className="a-follow__a is-off" aria-disabled>
                    {inner}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
