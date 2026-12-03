"use client";

import Link from "next/link";

import Image from "next/image";
import clsx from "clsx";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { nav, quickAccess, school, staffLogin, studentLogin } from "@/content/school";
import { withConcept } from "@/lib/concept";
import SignInMenu from "@/components/shared/signin/SignInMenu";
import { brand } from "@/content/media";
import { useLenis } from "@/components/shared/SmoothScroll";
import { useForms } from "@/components/shared/forms/FormsProvider";
import Icon from "./Icons";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Westbourne-style floating pill navigation + round menu button. Adapts to the section beneath it. */
/** Section links; the Alumni item carries the concept so the alumni area links back here. */
const links = withConcept(nav, "a");

export default function Nav() {
  const [onLight, setOnLight] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const lenis = useLenis();
  const forms = useForms();
  const openForm = (k: "admission" | "alumni" | "career" | "contact" | "visit") => {
    setOpen(false);
    forms.open(k);
  };

  // Theme under the bar via IntersectionObserver (no layout reads in scroll handlers).
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setOnLight((e.target as HTMLElement).dataset.aTheme === "light");
        });
      },
      { rootMargin: "-44px 0px -94% 0px" },
    );
    document.querySelectorAll<HTMLElement>("[data-a-theme]").forEach((s) => io.observe(s));
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (open) lenis?.stop();
    else lenis?.start();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, lenis]);

  return (
    <>
      <header className={clsx("a-nav", onLight && "is-light", scrolled && "is-scrolled", open && "is-open")}>
        <a href="#top" className="a-nav__brand" aria-label={`${school.name}, ${school.city}, home`}>
          <Image src={brand.crest.src} width={brand.crest.width} height={brand.crest.height} alt="" sizes="40px" loading="eager" className="a-nav__crest" />
          <span className="a-nav__word">
            <span>{school.name}</span>
            <small>{school.city} · Est. {school.founded.year}</small>
          </span>
        </a>
        <nav className="a-nav__pill" aria-label="Main">
          {links.map((n) => (
              <a key={n.href} href={n.href}>
                {n.label}
              </a>
          ))}
        </nav>
        <div className="a-nav__right">
          <SignInMenu dir="a" className="a-nav__login">
            <Icon name="user" size={17} />
            <span className="a-nav__login-t">Sign in</span>
          </SignInMenu>
          <button type="button" className="a-nav__apply" aria-haspopup="dialog" onClick={() => forms.open("admission")}>
            Apply {school.admissionsOpen}
          </button>
          <button type="button" className="a-nav__menu" aria-expanded={open} aria-controls="a-menu" onClick={() => setOpen((o) => !o)} aria-label={open ? "Close menu" : "Open menu"}>
            <span />
            <span />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="a-menu"
            className="a-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <div className="a-menu__inner">
              <ul className="a-menu__main">
                {links.map((n, i) => (
                  <motion.li key={n.href} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.05, duration: 0.9, ease: EASE }}>
                    <a href={n.href} onClick={() => setOpen(false)}>
                      <span className="a-menu__n">0{i + 1}</span>
                      {n.label}
                    </a>
                  </motion.li>
                ))}
              </ul>
              <motion.div className="a-menu__side" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }}>
                <p className="a-menu__h">Quick access</p>
                <ul className="a-menu__quick">
                  {quickAccess.map((q) => (
                    <li key={q.label}>
                      <a href={q.href} onClick={() => setOpen(false)}>
                        <Icon name={q.icon} size={16} /> {q.label}
                      </a>
                    </li>
                  ))}
                </ul>
                <div className="a-menu__login">
                  <Link href="/a/student" className="a-btn a-btn--light">
                    <span className="a-btn__t">{studentLogin.label}</span>
                    <span className="a-btn__i" aria-hidden>
                      <Icon name="user" size={16} />
                    </span>
                  </Link>
                  <Link href="/a/teacher" className="a-btn a-btn--light">
                    <span className="a-btn__t">{staffLogin.label}</span>
                  </Link>
                </div>
                <div className="a-menu__forms">
                  <button type="button" onClick={() => openForm("admission")} className="a-btn a-btn--primary">
                    <span className="a-btn__t">Apply for {school.admissionsOpen}</span>
                  </button>
                  <button type="button" onClick={() => openForm("visit")} className="a-btn a-btn--light">
                    <span className="a-btn__t">Book a visit</span>
                  </button>
                  <button type="button" onClick={() => openForm("career")} className="a-btn a-btn--light">
                    <span className="a-btn__t">Teach with us · Openings</span>
                  </button>
                </div>
                <p className="a-menu__h">Get in touch</p>
                <p className="a-menu__addr">
                  {school.address.line1}
                  <br />
                  {school.address.line2}
                </p>
                <p className="a-menu__addr">
                  <a href={`tel:${school.phones[0].replace(/\s/g, "")}`}>{school.phones[0]}</a>
                  <br />
                  <button type="button" className="a-menu__link" onClick={() => openForm("contact")}>
                    Send an enquiry →
                  </button>
                </p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
