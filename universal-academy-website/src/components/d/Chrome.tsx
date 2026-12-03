"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { school, downloads } from "@/content/school";
import { CredentialStrip, MobileDock, SchoolMap } from "@/components/r2";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { alumniHref } from "@/lib/concept";
import Icon from "./icons";
import FilmProvider from "./FilmDialog";
import { JsFlag } from "./Reveal";
import Boot from "./Boot";
import RideProvider from "./RideOverlay";
import { Logo } from "./Logo";
export { Logo };

const PHONE = school.phones[0];
const TEL = `tel:+${PHONE.replace(/\D/g, "")}`;
/** The CISCE school code is not published yet ("to confirm"): say so instead of printing the placeholder. */
const CODE_KNOWN = !!school.affiliationNo && !/to confirm/i.test(school.affiliationNo);

export const NAV = [
  { label: "About", href: "/d#about" },
  { label: "Academics", href: "/d#why" },
  { label: "Sports", href: "/d/sports" },
  { label: "Admissions", href: "/d/admissions" },
  { label: "Transport", href: "/d/transport" },
  { label: "Results", href: "/d#results" },
  { label: "Alumni", href: alumniHref("d") },
];

function SignIn() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const items = [
    { href: "/d/student", t: "Students & parents", s: "Timetable, homework, marks" },
    { href: "/d/teacher", t: "Staff", s: "Register, classroom, gradebook" },
    { href: alumniHref("d", "/alumni/login"), t: "Alumni", s: "The alumni network" },
  ];
  return (
    <div className="d-signin" ref={root}>
      <button type="button" className="d-btn d-btn--quiet" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <Icon name="user" size={18} /> Sign in
      </button>
      <div id={id} className="d-signin__pop" hidden={!open}>
        <p>Sign in as</p>
        {items.map((i) => (
          <a key={i.href} href={i.href} onClick={() => setOpen(false)}>
            <b>{i.t}</b>
            <span>{i.s}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

export function Header() {
  const forms = useForms();
  const [menu, setMenu] = useState(false);
  const [stuck, setStuck] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const on = () => setStuck(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", key);
    };
  }, [menu]);

  return (
    <>
      <div className="d-top">
        <div className="d-wrap d-top__in">
          <div className="d-top__cred">
            <CredentialStrip variant="bar" ids={["board", "affiliation"]} />
          </div>
          <p className="d-top__micro">
            {school.board} · {CODE_KNOWN ? `School code ${school.affiliationNo}` : school.boardExams} · {school.gradesShort}
          </p>
          <p className="d-top__tel">
            <a href={TEL}>
              <Icon name="phone" size={14} /> {PHONE}
            </a>
          </p>
        </div>
      </div>
      <header className={clsx("d-head", stuck && "is-stuck", pathname === "/d" && "d-head--home")}>
        <div className="d-wrap d-head__in">
          <Link href="/d" className="d-head__logo" aria-label={`${school.fullName}, home`}>
            <Logo />
            <Logo short className="d-logo--short" />
          </Link>
          <nav className="d-nav" aria-label="Main">
            {NAV.map((n) => (
              <Link key={n.label} href={n.href}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="d-head__right">
            <div className="d-head__signin">
              <SignIn />
            </div>
            <button type="button" className="d-btn d-btn--orange d-head__apply" aria-haspopup="dialog" onClick={() => forms.open("admission")}>
              Apply {school.admissionsOpen}
            </button>
            <button type="button" className="d-burger" aria-expanded={menu} aria-controls="d-menu" aria-label={menu ? "Close menu" : "Open menu"} onClick={() => setMenu((m) => !m)}>
              <Icon name={menu ? "close" : "menu"} size={24} />
            </button>
          </div>
        </div>
      </header>

      <div id="d-menu" className={clsx("d-menu", menu && "is-open")} aria-hidden={!menu} {...(!menu ? { inert: true } : {})}>
        <div className="d-menu__in">
          <ol className="d-menu__links">
            {NAV.map((n, i) => (
              <li key={n.label} style={{ ["--i" as string]: i }}>
                <Link href={n.href} onClick={() => setMenu(false)}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {n.label}
                </Link>
              </li>
            ))}
          </ol>
          <div className="d-menu__sign">
            <p>Sign in</p>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/d/student">Students & parents</a>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/d/teacher">Staff</a>
            <a href={alumniHref("d", "/alumni/login")}>Alumni</a>
          </div>
          <div className="d-menu__act">
            <button type="button" className="d-btn d-btn--orange d-btn--lg" onClick={() => { setMenu(false); forms.open("admission"); }}>
              Apply {school.admissionsOpen}
            </button>
            <a className="d-btn d-btn--line d-btn--lg" href={TEL}>
              <Icon name="phone" size={18} /> {PHONE}
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

/** A drawn-style map of the school's neighbourhood (a still image made from the real map; no network calls). */
function MapEmbed() {
  return (
    <div className="d-map d-map--drawn" data-img-slot="d-footer-map">
      <SchoolMap variant="footer" />
    </div>
  );
}

export function Footer() {
  const forms = useForms();
  const syllabus = downloads.syllabus[0];
  const q = encodeURIComponent(school.address.mapsQuery);
  const tel = (p: string) => `tel:+${p.replace(/\D/g, "")}`;
  return (
    <footer className="d-foot" id="contact">
      <div className="d-wrap">
        <div className="d-foot__cta">
          <div>
            <p className="d-foot__eyebrow">Admissions {school.admissionsOpen}</p>
            <h2>Come and see the school.</h2>
          </div>
          <div className="d-foot__ctabtns">
            <button type="button" className="d-btn d-btn--orange d-btn--lg" onClick={() => forms.open("admission")}>Apply {school.admissionsOpen}</button>
            <button type="button" className="d-btn d-btn--ghostlight d-btn--lg" onClick={() => forms.open("visit")}>Book a visit</button>
            <a className="d-btn d-btn--ghostlight d-btn--lg" href={tel(PHONE)}><Icon name="phone" size={18} /> Call</a>
          </div>
        </div>

        <div className="d-foot__where">
          <MapEmbed />
          <div className="d-foot__card">
            <Logo />
            <address>
              <p>{school.address.line1}<br />{school.address.line2}</p>
              <p>
                {school.phones.map((p, i) => (
                  <span key={p}>{i > 0 && " · "}<a href={tel(p)}>{p}</a></span>
                ))}
              </p>
              <p><a href={`mailto:${school.email}`} className="d-foot__mail">{school.email}</a></p>
            </address>
            <div className="d-foot__maplinks">
              <a className="d-btn d-btn--orange" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
              <a className="d-btn d-btn--line" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer">Get directions</a>
            </div>
            <ul className="d-social">
              {school.social.map((s) => {
                const icon = s.name === "Facebook" ? "fb" : s.name === "Instagram" ? "ig" : s.name === "YouTube" ? "yt" : "ln";
                return (
                  <li key={s.name}>
                    {s.href ? (
                      <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name}><Icon name={icon} size={20} /></a>
                    ) : (
                      <span aria-label={`${s.name}, link to come`} title="Link to come from the school"><Icon name={icon} size={20} /></span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="d-foot__cols">
          <div>
            <h3>Explore</h3>
            <ul>
              <li><Link href="/d#about">About us</Link></li>
              <li><Link href="/d#why">Academics</Link></li>
              <li><Link href="/d/sports">Sports</Link></li>
              <li><Link href="/d/transport">Transport</Link></li>
              <li><Link href="/d#results">Results</Link></li>
              <li><a href={alumniHref("d")}>Alumni</a></li>
            </ul>
          </div>
          <div>
            <h3>Admissions and parents</h3>
            <ul>
              <li><Link href="/d/admissions">Admissions {school.admissionsOpen}</Link></li>
              <li><Link href="/d/admissions#fees">Fee structure</Link></li>
              <li><Link href="/d/admissions#documents">Documents checklist</Link></li>
              <li><Link href="/d/admissions#defence">Moving to Dehradun</Link></li>
              <li><Link href="/d#news">Notices and circulars</Link></li>
              <li><button type="button" className="d-foot__btn" onClick={() => forms.open("contact")}>Send an enquiry</button></li>
            </ul>
          </div>
          <div>
            <h3>Documents</h3>
            <ul>
              <li><Link href="/d/disclosure">School information</Link></li>
              <li><Link href="/d/disclosure#tc">Transfer certificate</Link></li>
              <li><a href={syllabus.href}>Syllabus 2026–27</a></li>
              <li><a href={downloads.ncert.href}>Book list ({school.boardExams.replace(" & ", " / ")})</a></li>
              <li>Privacy policy <small>to come</small></li>
              <li>Terms and conditions <small>to come</small></li>
            </ul>
          </div>
        </div>

        <p className="d-foot__legal">
          <span>© {new Date().getFullYear()} {school.fullName}</span>
          <span>{school.board} ({school.boardExams}) · {CODE_KNOWN ? `School code ${school.affiliationNo}` : "School code to come from the school"}</span>
          <span>Demo · sample data: items marked “to confirm” are not final.</span>
        </p>
      </div>
    </footer>
  );
}

/** Header, footer, dock and the film player around every Green Days page. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <FilmProvider>
     <RideProvider>
      <JsFlag />
      <Boot />
      <a href="#main" className="d-skip">Skip to content</a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <MobileDock concept="d" />
     </RideProvider>
    </FilmProvider>
  );
}
