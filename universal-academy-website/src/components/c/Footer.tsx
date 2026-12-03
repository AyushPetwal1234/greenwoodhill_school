"use client";

import Link from "next/link";

import Image from "next/image";
import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { brand } from "@/content/media";
import { footer, school, staffLogin, studentLogin } from "@/content/school";
import { brandV2 } from "@/content/brand";
import Placeholder from "@/components/shared/Placeholder";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { useNewsletter } from "@/components/shared/forms/useNewsletter";
import type { FormKind } from "@/components/shared/forms/config";
import { Icon, Label } from "./ui";
import Dust from "./Dust";
import { alumniHref } from "@/lib/concept";

const SOCIAL_ICON: Record<string, string> = { Facebook: "facebook", Instagram: "instagram", YouTube: "youtube", LinkedIn: "linkedin" };
/** Footer links that open a form instead of a page. */
const LINK_FORM: Record<string, FormKind> = { Careers: "career" };
/** The motto as three sign-off words, the last in italics: "Dedicated" "to" "excellence." */
const SIGNOFF = (() => {
  const w = brandV2.tagline.split(" ");
  const last = w.pop() ?? "";
  return [w[0] ?? "", w.slice(1).join(" "), `${last.charAt(0).toLowerCase()}${last.slice(1)}.`];
})();

/** Stylised, not-to-scale map of Mothrowala, off the Haridwar Bypass, with a pulsing gold pin. */
function ValleyMap() {
  return (
    <svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" className="c-map__svg" role="img" aria-label={`Illustrated map: ${school.name} on Mothrowala Road, off the Haridwar Bypass, in south Dehradun. Not to scale.`}>
      <defs>
        <radialGradient id="c-map-bg" cx="50%" cy="62%" r="75%">
          <stop offset="0" stopColor="#134232" />
          <stop offset="1" stopColor="#06140f" />
        </radialGradient>
        <pattern id="c-map-grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V30" fill="none" stroke="rgba(226,194,127,.06)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="600" height="420" fill="url(#c-map-bg)" />
      <rect width="600" height="420" fill="url(#c-map-grid)" />
      {/* foothills to the north */}
      <g fill="none" stroke="rgba(226,194,127,.35)" strokeWidth="1">
        <path d="M0 70 L50 40 L95 62 L150 22 L205 58 L260 30 L320 64 L380 26 L440 60 L500 34 L560 58 L600 44" />
        <path d="M0 92 L60 68 L120 86 L180 56 L250 84 L320 60 L390 88 L460 62 L530 84 L600 70" opacity=".55" />
      </g>
      <text x="300" y="18" textAnchor="middle" className="c-map__hills">Mussoorie hills · north</text>
      {/* roads */}
      <g fill="none" strokeLinecap="round">
        <path d="M300 110 C 310 170, 290 220, 300 280 S 320 360, 330 420" stroke="rgba(244,243,236,.22)" strokeWidth="6" />
        <path d="M120 250 C 200 262, 260 270, 300 280 S 430 296, 600 300" stroke="rgba(244,243,236,.16)" strokeWidth="4" />
        <path d="M300 280 C 330 300, 360 318, 392 330" stroke="#E2C27F" strokeWidth="2.4" className="c-map__route" />
        <path d="M0 360 C 120 340, 220 372, 330 360" stroke="rgba(244,243,236,.1)" strokeWidth="3" />
      </g>
      {/* landmarks */}
      <g className="c-map__mark">
        <circle cx="300" cy="118" r="5" />
        <text x="314" y="122">Dehradun city centre</text>
      </g>
      <g className="c-map__mark">
        <circle cx="296" cy="214" r="5" />
        <text x="310" y="218">ISBT Dehradun</text>
      </g>
      <text x="128" y="244" className="c-map__road" transform="rotate(8 128 244)">Haridwar Bypass</text>
      <text x="420" y="378" className="c-map__area">MOTHROWALA</text>
      <text x="306" y="338" className="c-map__road" transform="rotate(28 306 338)">Mothrowala Road</text>
      {/* the school */}
      <g className="c-map__pin" transform="translate(392 330)">
        <circle r="34" className="c-map__pulse" />
        <circle r="34" className="c-map__pulse c-map__pulse--2" />
        <circle r="9" fill="#E2C27F" />
        <circle r="3.5" fill="#06140f" />
      </g>
      <g transform="translate(410 300)">
        <rect x="0" y="-18" width="172" height="26" rx="13" fill="#F4F3EC" />
        <text x="86" y="0" textAnchor="middle" className="c-map__label">
          {school.name}
        </text>
      </g>
      {/* compass */}
      <g transform="translate(548 372)" className="c-map__compass">
        <circle r="18" />
        <path d="M0 -14 L4 0 L0 14 L-4 0 Z" />
        <text y="-22" textAnchor="middle">N</text>
      </g>
      <text x="16" y="408" className="c-map__note">Illustrative · not to scale</text>
    </svg>
  );
}

/** "Stay connected": the school gazette by email. Saves to the local inbox via /api/forms. */
function Newsletter() {
  const n = useNewsletter("c");
  const done = n.state === "done";
  return (
    <section className="c-nl" aria-labelledby="c-nl-title">
      <div className="c-nl__copy">
        <Label hi="समाचार पत्र" en="Stay connected" />
        <h2 id="c-nl-title" className="c-nl__title">
          The Gazette, <em>in your inbox</em>
        </h2>
        <p className="c-nl__lede">One letter a month: results, events and notices.</p>
      </div>
      <div className="c-nl__box">
        {done ? (
          <div className="c-nl__done" role="status">
            <span className="c-nl__seal" aria-hidden>
              <Icon name="mail" size={22} />
            </span>
            <div>
              <p className="c-nl__thanks">You are on the list.</p>
              <p className="c-nl__ref">
                Reference <strong>{n.ref}</strong> · {n.email}
              </p>
              <button type="button" className="c-textbtn c-textbtn--light" onClick={n.reset}>
                Add another email
              </button>
            </div>
          </div>
        ) : (
          <form className="c-nl__form" onSubmit={n.submit} noValidate>
            <label htmlFor="c-nl-email" className="c-nl__label">
              Email address
            </label>
            <div className={`c-nl__row ${n.error ? "is-error" : ""}`}>
              <input
                id="c-nl-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={n.email}
                onChange={(e) => n.setEmail(e.target.value)}
                aria-invalid={!!n.error}
                aria-describedby="c-nl-msg"
                className="c-nl__input"
              />
              <button type="submit" className="c-btn c-btn--gold c-nl__btn" disabled={n.state === "sending"}>
                {n.state === "sending" ? "Sending…" : "Subscribe"} <Icon name="arrow" size={16} />
              </button>
            </div>
            <p id="c-nl-msg" className="c-nl__msg" aria-live="polite">
              {n.error ?? "No spam. Unsubscribe any time."}
            </p>
          </form>
        )}
      </div>
    </section>
  );
}

/** Follow us strip, one-line sign-off, a ceremonial invitation to visit with a map, and the footer. */
export default function Footer() {
  const root = useRef<HTMLElement>(null);
  const [live, setLive] = useState(false);
  const forms = useForms();

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.from(q(".c-social__item"), { y: 30, autoAlpha: 0, stagger: 0.07, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: q(".c-social")[0], start: "top 85%", once: true } });
      const tl = gsap.timeline({ scrollTrigger: { trigger: q(".c-signoff")[0], start: "top 75%", once: true }, defaults: { ease: "expo.out" } });
      tl.from(q(".c-signoff__w > span"), { yPercent: 110, duration: 1.6, stagger: 0.14 }, 0)
        .from(q(".c-signoff__rule"), { scaleX: 0, duration: 1.6, ease: "power3.inOut" }, 0.5)
        .from(q(".c-signoff__cta > *"), { y: 20, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0.7);
      const inv = gsap.timeline({ scrollTrigger: { trigger: q(".c-visit")[0], start: "top 75%", once: true }, defaults: { ease: "expo.out" } });
      inv.from(q(".c-invite"), { y: 60, rotate: -1.5, autoAlpha: 0, duration: 1.6 }, 0)
        .fromTo(q(".c-invite .c-draw"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2, ease: "power2.inOut" }, 0.2)
        .from(q(".c-map"), { clipPath: "inset(0 0 0 100%)", duration: 1.8, ease: "expo.inOut" }, 0.2)
        .fromTo(q(".c-map__route"), { strokeDasharray: "0 400" }, { strokeDasharray: "400 0", duration: 2, ease: "power2.inOut" }, 1);
      gsap.from(q(".c-foot__col"), { y: 30, autoAlpha: 0, stagger: 0.08, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: q(".c-foot__cols")[0], start: "top 90%", once: true } });
    },
    { scope: root },
  );

  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(school.address.mapsQuery)}&output=embed`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(school.address.mapsQuery)}`;

  return (
    <footer ref={root} id="footer" className="c-footer c-tone--night">
      <Dust density={0.5} />
      <section className="c-social" aria-label="Follow us">
        <Label hi="जुड़ें" en="Follow us · Stay connected" className="c-social__label" />
        <ul className="c-social__list">
          {school.social.map((s) => (
            <li key={s.name}>
              {s.href ? (
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="c-social__item">
                  <span className="c-social__ic">
                    <Icon name={SOCIAL_ICON[s.name]} size={20} />
                  </span>
                  <span className="c-social__name">{s.name}</span>
                  <Icon name="arrow" size={16} className="c-social__arrow" />
                </a>
              ) : (
                <span className="c-social__item is-off">
                  <span className="c-social__ic">
                    <Icon name={SOCIAL_ICON[s.name]} size={20} />
                  </span>
                  <span className="c-social__name">{s.name}</span>
                  <Placeholder status={s.status ?? "placeholder"} label="To come" />
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <Newsletter />

      <section id="admissions" className="c-signoff" aria-label="Admissions">
        <p className="c-signoff__words" aria-label={`${brandV2.tagline}.`}>
          <span className="c-signoff__w">
            <span>{SIGNOFF[0]}</span>
          </span>{" "}
          <span className="c-signoff__w">
            <span>{SIGNOFF[1]}</span>
          </span>{" "}
          <span className="c-signoff__w">
            <span>
              <em>{SIGNOFF[2]}</em>
            </span>
          </span>
        </p>
        <span className="c-signoff__rule" aria-hidden />
        <div className="c-signoff__cta">
          <p className="c-signoff__open">
            <span className="c-label">Admissions open · {school.admissionsOpen}</span>
            Playgroup to Class XII.
          </p>
          <button type="button" className="c-btn c-btn--gold" aria-haspopup="dialog" onClick={() => forms.open("admission")}>
            Begin admission <Icon name="arrow" size={18} />
          </button>
          <button type="button" className="c-btn c-btn--line" aria-haspopup="dialog" onClick={() => forms.open("visit")}>
            Book a visit
          </button>
        </div>
      </section>

      <section className="c-visit" aria-label="Visit us">
        <div className="c-invite">
          <svg className="c-invite__border" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <rect className="c-draw" pathLength={1} x="1.5" y="1.5" width="97" height="97" fill="none" stroke="currentColor" strokeWidth=".35" />
          </svg>
          <Image src={brand.crest.src} width={brand.crest.width} height={brand.crest.height} alt="" className="c-invite__crest" sizes="56px" />
          <p className="c-invite__kicker">You are cordially invited</p>
          <h2 className="c-invite__title">
            to visit <em>{school.name}</em>
          </h2>
          <span className="c-invite__rule" aria-hidden />
          <address className="c-invite__addr">
            {school.address.line1}
            <br />
            {school.address.line2}, {school.address.state}
          </address>
          <p className="c-invite__lines">
            <a href={`tel:${school.phones[0].replace(/\s/g, "")}`}>{school.phones[0]}</a>
            <span aria-hidden>·</span>
            <a href={`mailto:${school.email}`}>{school.email}</a>
          </p>
          <div className="c-invite__ctas">
            <button type="button" className="c-btn c-btn--gold" aria-haspopup="dialog" onClick={() => forms.open("visit")}>
              Book a visit <Icon name="calendar" size={16} />
            </button>
            <button type="button" className="c-btn c-btn--line" aria-haspopup="dialog" onClick={() => forms.open("contact")}>
              Send an enquiry
            </button>
          </div>
        </div>
        <div className="c-map">
          {live ? (
            <iframe data-cursor-hide title={`Google Map: ${school.name}, ${school.city}`} src={mapSrc} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="c-map__live" />
          ) : (
            <ValleyMap />
          )}
          <div className="c-map__bar">
            <a href={directions} target="_blank" rel="noopener noreferrer" className="c-textbtn c-textbtn--light">
              Get directions <Icon name="arrow" size={16} />
            </a>
            <button type="button" className="c-textbtn c-textbtn--light" onClick={() => setLive((v) => !v)} aria-pressed={live}>
              {live ? "Illustrated map" : "Google Map"} <Icon name="pin" size={16} />
            </button>
          </div>
        </div>
      </section>

      <div className="c-foot">
        <div className="c-foot__cols">
          <nav className="c-foot__col" aria-label="Useful links and downloads">
            <h2 className="c-foot__h">Useful links & downloads</h2>
            <ul>
              {footer.useful.map((l) => (
                <li key={l}>
                  <a href="#footer">{l}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="c-foot__col">
            <h2 className="c-foot__h">Get in touch</h2>
            <ul>
              <li>
                <button type="button" onClick={() => forms.open("contact")} aria-haspopup="dialog">
                  Enquiry form
                </button>
              </li>
              <li>
                <button type="button" onClick={() => forms.open("contact")} aria-haspopup="dialog">
                  Contact us
                </button>
              </li>
              {school.phones.slice(1).map((p) => (
                <li key={p}>
                  <a href={`tel:${p.replace(/\s/g, "")}`}>{p}</a>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => setLive(true)}>
                  Google Map
                </button>
              </li>
            </ul>
          </div>
          <nav className="c-foot__col" aria-label="Quick access">
            <h2 className="c-foot__h">Quick access</h2>
            <ul>
              {footer.quick.map((l) => (
                <li key={l}>
                  {LINK_FORM[l] ? (
                    <button type="button" onClick={() => forms.open(LINK_FORM[l])} aria-haspopup="dialog">
                      {l} · current openings
                    </button>
                  ) : (
                    <a href="#footer">{l}</a>
                  )}
                </li>
              ))}
              <li>
                <Link href={alumniHref("c", "/alumni/login?join=1")}>Alumni registration</Link>
              </li>
              <li>
                <Link href="/c/student">{studentLogin.label}</Link>
              </li>
              <li>
                <Link href="/c/teacher">{staffLogin.label}</Link>
              </li>
            </ul>
          </nav>
          <div className="c-foot__col">
            <h2 className="c-foot__h">Important information</h2>
            <ul>
              {footer.important.map((l) => (
                <li key={l}>{l.startsWith("©") ? <span>{l}</span> : <a href="#footer">{l}</a>}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="c-foot__base">
          <span className="c-foot__line" aria-hidden />
          <a href="#top" className="c-foot__crest" aria-label="Back to top">
            <Image src={brand.crest.src} width={brand.crest.width} height={brand.crest.height} alt="" sizes="64px" />
          </a>
          <span className="c-foot__line" aria-hidden />
        </div>
        <p className="c-foot__legal">
          {school.name}, {school.city} · Affiliated to {school.board}, New Delhi (ICSE · ISC) · CISCE code: to be confirmed
        </p>
      </div>
    </footer>
  );
}
