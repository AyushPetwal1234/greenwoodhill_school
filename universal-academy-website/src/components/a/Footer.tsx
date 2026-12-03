"use client";

import Link from "next/link";

import Image from "next/image";
import clsx from "clsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { footer, school, staffLogin, studentLogin } from "@/content/school";
import { useNewsletter } from "@/components/shared/forms/useNewsletter";
import { brand } from "@/content/media";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { useLenis } from "@/components/shared/SmoothScroll";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import Icon from "./Icons";
import { alumniHref } from "@/lib/concept";

const RIDGE: [number, number][] = [[0, 74], [110, 40], [210, 66], [330, 22], [450, 58], [560, 30], [690, 70], [800, 18], [930, 54], [1050, 28], [1170, 64], [1290, 34], [1420, 60], [1520, 38], [1600, 52]];
const ridgeD = (flat: boolean) => `M0 120 ${RIDGE.map(([x, y]) => `L${x} ${flat ? 120 : y}`).join(" ")} L1600 120Z`;

/* ---------------- Valley map ----------------
 * Stylised map of south Dehradun. Positions come from approximate coordinates projected onto an 800×560 box
 * (x = (lon − 77.9578) × 5000, y = (30.3378 − lat) × 5000), centred so the school (30.24496, 78.02503, from its
 * Google Maps listing) sits low in the frame. Not to scale; a Get directions link opens Google Maps.
 */
type Place = { id: string; name: string; note: string; x: number; y: number };
const SCHOOL = { x: 336, y: 464 };
const PLACES: Place[] = [
  { id: "isbt", name: "ISBT Dehradun", note: "Inter-state bus terminal", x: 199, y: 251 },
  { id: "station", name: "Railway Station", note: "Dehradun station", x: 372, y: 106 },
  { id: "clock", name: "Clock Tower", note: "Ghanta Ghar, city centre", x: 420, y: 68 },
];
const EDGES = [
  { id: "mussoorie", name: "Mussoorie", dir: "↑", x: 620, y: 18 },
  { id: "airport", name: "Jolly Grant Airport", dir: "↘", x: 772, y: 540 },
];

function contour(y0: number, amp: number, phase: number, k: number, down: boolean) {
  let d = `M-20 ${y0}`;
  for (let x = -20; x <= 820; x += 20) {
    const y = y0 + Math.sin(x / 70 + phase + k * 0.5) * amp + Math.cos(x / 31 - k) * amp * 0.35 + (down ? k * 9 : -k * 9);
    d += ` L${x} ${y.toFixed(1)}`;
  }
  return d;
}

function curve(a: { x: number; y: number }, b: { x: number; y: number }) {
  const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.18;
  const my = (a.y + b.y) / 2 - (b.x - a.x) * 0.18;
  return `M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`;
}

function ValleyMap() {
  const [hot, setHot] = useState<string | null>(null);
  const north = useMemo(() => Array.from({ length: 9 }, (_, k) => contour(96, 10, 0.4, k, false)), []);
  const south = useMemo(() => Array.from({ length: 6 }, (_, k) => contour(520, 8, 2.1, k, true)), []);
  const dest = encodeURIComponent(school.address.mapsQuery);

  return (
    <div className="a-vmap">
      <svg viewBox="0 0 800 560" className="a-vmap__svg" role="img" aria-label={`Stylised map of south Dehradun showing ${school.name} at Mothrowala and nearby landmarks`}>
        <defs>
          <radialGradient id="a-vmap-glow" cx="42%" cy="83%" r="45%">
            <stop offset="0" stopColor="rgba(242,166,90,.28)" />
            <stop offset="1" stopColor="rgba(242,166,90,0)" />
          </radialGradient>
          <pattern id="a-vmap-dots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="rgba(255,255,255,.07)" />
          </pattern>
        </defs>
        <rect width="800" height="560" fill="url(#a-vmap-dots)" />
        <rect width="800" height="560" fill="url(#a-vmap-glow)" />
        {/* Mussoorie ridge to the north, Shivaliks to the south */}
        <g className="a-vmap__contours">
          {north.map((d, i) => (
            <path key={`n${i}`} d={d} style={{ ["--i" as string]: i }} />
          ))}
          {south.map((d, i) => (
            <path key={`s${i}`} d={d} style={{ ["--i" as string]: i }} />
          ))}
        </g>
        <text x="40" y="34" className="a-vmap__region">
          Mussoorie hills
        </text>
        <text x="40" y="548" className="a-vmap__region">
          Shivalik range
        </text>
        {/* seasonal streams, drawn freehand */}
        <path className="a-vmap__river" d="M420 60 C430 140 400 200 418 260 S 470 360 452 430 S 470 520 488 580" />
        <path className="a-vmap__river" d="M250 70 C240 150 270 210 250 290 S 210 400 236 470 S 220 540 230 580" />

        {/* lines of sight from the school */}
        {PLACES.map((p) => (
          <path key={p.id} d={curve(SCHOOL, p)} className={clsx("a-vmap__route", hot === p.id && "is-on")} />
        ))}

        {PLACES.map((p) => (
          <g
            key={p.id}
            className={clsx("a-vmap__place", hot === p.id && "is-on")}
            transform={`translate(${p.x} ${p.y})`}
            tabIndex={0}
            role="button"
            aria-label={`${p.name}, ${p.note}`}
            onPointerEnter={() => setHot(p.id)}
            onPointerLeave={() => setHot(null)}
            onFocus={() => setHot(p.id)}
            onBlur={() => setHot(null)}
          >
            <circle r="40" className="a-vmap__hit" /* big enough to tap on phones, where the map scales down */ />
            <circle r="5" />
            <text x="12" y="4">
              {p.name}
            </text>
          </g>
        ))}
        {EDGES.map((e) => (
          <text key={e.id} x={e.x} y={e.y} className="a-vmap__edge" textAnchor="end">
            {e.name} {e.dir}
          </text>
        ))}

        {/* the school */}
        <g transform={`translate(${SCHOOL.x} ${SCHOOL.y})`} className="a-vmap__school">
          <circle r="34" className="a-vmap__pulse" />
          <circle r="34" className="a-vmap__pulse a-vmap__pulse--2" />
          <circle r="11" className="a-vmap__dot" />
          <circle r="4" fill="#173F30" />
        </g>
        <g transform={`translate(${SCHOOL.x + 24} ${SCHOOL.y - 46})`} className="a-vmap__tag">
          <rect width="236" height="54" rx="27" />
          <text x="22" y="23" className="a-vmap__tag-t">
            {school.name}
          </text>
          <text x="22" y="40" className="a-vmap__tag-s">
            {school.address.line1}
          </text>
        </g>

        {/* compass */}
        <g transform="translate(748 70)" className="a-vmap__compass" aria-hidden>
          <circle r="22" />
          <path d="M0 -15 L5 2 L0 -2 L-5 2Z" />
          <text y="-28" textAnchor="middle">
            N
          </text>
        </g>
      </svg>

      <div className="a-vmap__bar">
        <p className="a-mono">Stylised map · positions approximate</p>
        <div className="a-vmap__btns">
          <a className="a-btn a-btn--primary" href={`https://www.google.com/maps/dir/?api=1&destination=${dest}`} target="_blank" rel="noreferrer">
            <span className="a-btn__t">Get directions</span>
            <span className="a-btn__i" aria-hidden>
              <Icon name="arrowUR" size={16} />
            </span>
          </a>
          <a className="a-btn a-btn--light" href={`https://www.google.com/maps/search/?api=1&query=${dest}`} target="_blank" rel="noreferrer">
            <span className="a-btn__t">Open in Google Maps</span>
            <span className="a-btn__i" aria-hidden>
              <Icon name="arrowUR" size={16} />
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}

/* ---------------- small pieces ---------------- */

function useDehradunTime() {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    const fmt = () => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date());
    const first = window.setTimeout(() => setT(fmt()), 0);
    const id = window.setInterval(() => setT(fmt()), 30000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  return t;
}

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={clsx("a-copy", done && "is-done")}
      aria-label={`Copy ${label}`}
      onClick={() => {
        navigator.clipboard
          ?.writeText(text)
          .then(() => {
            setDone(true);
            window.setTimeout(() => setDone(false), 1600);
          })
          .catch(() => {});
      }}
    >
      {done ? "Copied" : "Copy"}
    </button>
  );
}

function TopRing() {
  const ring = useRef<SVGCircleElement>(null);
  const lenis = useLenis();
  useEffect(() => {
    const c = ring.current;
    if (!c) return;
    const len = 2 * Math.PI * 22;
    c.style.strokeDasharray = String(len);
    const on = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      c.style.strokeDashoffset = String(len * (1 - p));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <button
      type="button"
      className="a-topring"
      aria-label="Back to the top"
      onClick={() => (lenis ? lenis.scrollTo(0, { duration: 2.2 }) : window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" }))}
    >
      <svg viewBox="0 0 52 52" aria-hidden>
        <circle cx="26" cy="26" r="22" className="a-topring__track" />
        <circle ref={ring} cx="26" cy="26" r="22" className="a-topring__bar" transform="rotate(-90 26 26)" />
      </svg>
      <span aria-hidden>↑</span>
    </button>
  );
}

/** "Stay connected" newsletter sign-up: saves to the demo inbox (/submissions) as kind "newsletter". */
function Newsletter() {
  const n = useNewsletter("a");
  const done = n.state === "done";
  return (
    <div className="a-news2">
      <div className="a-news2__copy">
        <p className="a-f2__h">Stay connected</p>
        <h2 className="a-news2__h">
          The week at school, <em>in your inbox.</em>
        </h2>
        <p className="a-news2__p">Notices, events and the 60-second week, once a week. No spam.</p>
      </div>
      <form className={clsx("a-news2__form", done && "is-done", n.state === "error" && "is-err")} onSubmit={n.submit} noValidate>
        {done ? (
          <p className="a-news2__ok" role="status">
            <span className="a-news2__tick" aria-hidden>
              <svg viewBox="0 0 24 24">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <span>
              <b>You&rsquo;re on the list.</b> Reference <span className="a-mono">{n.ref}</span>
            </span>
          </p>
        ) : (
          <>
            <label htmlFor="a-news2-email" className="a-news2__label">
              Email address
            </label>
            <div className="a-news2__row">
              <input
                id="a-news2-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={n.email}
                onChange={(e) => n.setEmail(e.target.value)}
                aria-invalid={!!n.error}
                aria-describedby="a-news2-msg"
                disabled={n.state === "sending"}
              />
              <button type="submit" className="a-btn a-btn--primary" disabled={n.state === "sending"}>
                <span className="a-btn__t">{n.state === "sending" ? "Signing up…" : "Sign up"}</span>
                <span className="a-btn__i" aria-hidden>
                  <Icon name="arrow" size={16} />
                </span>
              </button>
            </div>
          </>
        )}
        <p id="a-news2-msg" className="a-news2__msg" aria-live="polite">
          {n.error ?? ""}
        </p>
      </form>
    </div>
  );
}

/* ---------------- footer ---------------- */

const SOCIAL_ICON: Record<string, string> = { Facebook: "facebook", Instagram: "instagram", YouTube: "youtube", LinkedIn: "linkedin" };

export default function Footer() {
  const ref = useRef<HTMLElement>(null);
  const forms = useForms();
  const time = useDehradunTime();
  const address = `${school.address.line1}, ${school.address.line2}, ${school.address.state}`;

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(".a-f2__sign-w", { yPercent: 110, duration: 1.4, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: ".a-f2__sign", start: "top 92%" } });
      gsap.from(".a-f2__ridge path", { attr: { d: ridgeD(true) }, duration: 1.8, ease: "expo.out", scrollTrigger: { trigger: ref.current, start: "top 95%" } });
      gsap.from(".a-vmap__contours path", { strokeDashoffset: 900, duration: 2.4, ease: "power2.out", stagger: 0.04, scrollTrigger: { trigger: ".a-vmap", start: "top 80%" } });
      gsap.from(".a-vmap__place, .a-vmap__tag, .a-vmap__edge", { autoAlpha: 0, y: 10, duration: 0.9, ease: "expo.out", stagger: 0.08, delay: 0.4, scrollTrigger: { trigger: ".a-vmap", start: "top 80%" } });
      gsap.from(".a-f2__card", { y: 40, autoAlpha: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: ".a-f2__cards", start: "top 85%" } });
    },
    { scope: ref },
  );

  return (
    <footer ref={ref} id="footer" className="a-f2" data-a-theme="dark">
      <svg className="a-f2__ridge" viewBox="0 0 1600 120" preserveAspectRatio="none" aria-hidden>
        <path d={ridgeD(false)} />
      </svg>

      <div className="a-wrap">
        <div className="a-f2__head">
          <p className="a-f2__sign" aria-label="Rooted. Curious. Ready.">
            {["Rooted.", "Curious.", "Ready."].map((w, i) => (
              <span key={w} className="a-f2__sign-m" aria-hidden>
                <span className={clsx("a-f2__sign-w", i === 1 && "is-c")}>{w}</span>
              </span>
            ))}
          </p>
          <div className="a-f2__head-cta">
            <button type="button" className="a-btn a-btn--primary" onClick={() => forms.open("admission")}>
              <span className="a-btn__t">Apply for {school.admissionsOpen}</span>
              <span className="a-btn__i" aria-hidden>
                <Icon name="arrow" size={16} />
              </span>
            </button>
            <button type="button" className="a-btn a-btn--light" onClick={() => forms.open("visit")}>
              <span className="a-btn__t">Book a visit</span>
              <span className="a-btn__i" aria-hidden>
                <Icon name="arrowUR" size={16} />
              </span>
            </button>
          </div>
        </div>

        <div className="a-f2__main">
          <ValleyMap />

          <div className="a-f2__cards">
            <div className="a-f2__card a-f2__card--brand">
              <Image src={brand.crest.src} width={56} height={58} alt={`${school.name} crest`} />
              <div>
                <p className="a-f2__name">{school.fullName}</p>
                <p className="a-f2__tag">{school.tagline}.</p>
              </div>
            </div>

            <div className="a-f2__card">
              <p className="a-f2__k">
                <Icon name="pin" size={15} /> Address
              </p>
              <p className="a-f2__v">{address}</p>
              <Copy text={address} label="address" />
            </div>

            <div className="a-f2__card">
              <p className="a-f2__k">
                <Icon name="phone" size={15} /> Call the office
              </p>
              <p className="a-f2__v a-f2__phones">
                {school.phones.map((p) => (
                  <a key={p} href={`tel:${p.replace(/\s/g, "")}`}>
                    {p}
                  </a>
                ))}
              </p>
              <p className="a-f2__time a-mono">{time ? `In Dehradun it's ${time}` : " "}</p>
            </div>

            <div className="a-f2__card a-f2__card--wide">
              <p className="a-f2__k">
                <Icon name="mail" size={15} /> Write to us
              </p>
              <p className="a-f2__v a-f2__mail">{school.email}</p>
              <Copy text={school.email} label="email address" />
            </div>

            <button type="button" className="a-f2__card a-f2__card--enq" onClick={() => forms.open("contact")}>
              <span className="a-f2__k">Enquiry form</span>
              <span className="a-f2__enq-t">Send the school a message</span>
              <span className="a-f2__enq-i" aria-hidden>
                <Icon name="arrow" size={18} />
              </span>
            </button>
          </div>
        </div>

        <Newsletter />

        <div className="a-f2__links">
          <nav aria-label="Useful links and downloads">
            <p className="a-f2__h">Useful links &amp; downloads</p>
            <ul>
              {footer.useful.map((l) => (
                <li key={l}>
                  <a href="#footer" className="a-f2__a">
                    <Icon name="download" size={14} /> {l}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Quick access">
            <p className="a-f2__h">Quick access</p>
            <ul>
              {footer.quick.map((l) =>
                l === "Careers" ? (
                  <li key={l}>
                    <button type="button" className="a-f2__a" onClick={() => forms.open("career")}>
                      {l} · current openings
                    </button>
                  </li>
                ) : (
                  <li key={l}>
                    <a href="#news" className="a-f2__a">
                      {l}
                    </a>
                  </li>
                ),
              )}
              <li>
                <Link href={alumniHref("a", "/alumni/login?join=1")} className="a-f2__a">
                  Alumni registration
                </Link>
              </li>
              <li className="a-f2__login">
                <Link href="/a/student" className="a-f2__a">
                  <Icon name="user" size={14} /> {studentLogin.label}
                </Link>
                <Link href="/a/teacher" className="a-f2__a">
                  {staffLogin.label}
                </Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="Important information">
            <p className="a-f2__h">Important information</p>
            <ul>
              {footer.important.map((l) => (
                <li key={l}>{l.startsWith("©") ? <span className="a-f2__copy">{l}</span> : <a href="#footer" className="a-f2__a">{l}</a>}</li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="a-f2__h">Follow us · stay connected</p>
            <ul className="a-f2__social">
              {school.social.map((s) => (
                <li key={s.name}>
                  {s.href ? (
                    <a href={s.href} target="_blank" rel="noreferrer" aria-label={`${s.name} (opens in a new tab)`}>
                      <Icon name={SOCIAL_ICON[s.name]} size={18} />
                    </a>
                  ) : (
                    <span aria-label={`${s.name}: link to come from the school`} title="Link to come from the school">
                      <Icon name={SOCIAL_ICON[s.name]} size={18} />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="a-f2__bar">
          <p className="a-mono">
            Affiliated to {school.board} ({school.boardExams}), New Delhi · School code to confirm
          </p>
          <TopRing />
        </div>
      </div>
    </footer>
  );
}
