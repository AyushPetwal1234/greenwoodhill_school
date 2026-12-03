"use client";

import Link from "next/link";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { brand } from "@/content/media";
import { nav, school, staffLogin, studentLogin } from "@/content/school";
import { withConcept } from "@/lib/concept";
import SignInMenu from "@/components/shared/signin/SignInMenu";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { Icon } from "./ui";

/** Fixed header: hides on scroll down, returns on scroll up, gains a dark veil after the hero. */
/** Section links; the Alumni item carries the concept so the alumni area links back here. */
const links = withConcept(nav, "c");

export default function Header() {
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const last = useRef(0);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const forms = useForms();

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const dy = y - last.current;
        if (Math.abs(dy) > 6) setHidden(dy > 0 && y > 240);
        setSolid(y > window.innerHeight * 0.7);
        last.current = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className={clsx("c-header", hidden && !open && "is-hidden", (solid || open) && "is-solid")}>
        <a href="#top" className="c-header__brand" aria-label={`${school.name}, ${school.city}, back to top`}>
          <Image src={brand.crest.src} width={brand.crest.width} height={brand.crest.height} alt="" className="c-header__crest" sizes="40px" />
          <span className="c-header__name">
            {school.name}
            <small>
              {school.city} · Est. {school.founded.year}
            </small>
          </span>
        </a>
        <nav aria-label="Main" className="c-header__nav">
          {links.map((n) => (
              <a key={n.label} href={n.href}>
                {n.label}
              </a>
          ))}
        </nav>
        <div className="c-header__end">
          <SignInMenu dir="c" className="c-header__login">
            <Icon name="user" size={16} />
            <span>Sign in</span>
          </SignInMenu>
          <button type="button" className="c-header__apply" aria-haspopup="dialog" onClick={() => forms.open("admission")}>
            Apply {school.admissionsOpen}
          </button>
          <button
            ref={menuBtn}
            type="button"
            className="c-header__menu"
            aria-expanded={open}
            aria-controls="c-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </header>
      <div id="c-menu" className={clsx("c-menu", open && "is-open")} inert={!open}>
        <nav aria-label="Menu">
          {links.map((n, i) => (
            <a
              key={n.label}
              href={n.href}
              onClick={() => setOpen(false)}
              style={{ transitionDelay: `${80 + i * 50}ms` }}
            >
              <span className="c-menu__n">0{i + 1}</span>
              {n.label}
            </a>
          ))}
          <button type="button" className="c-btn c-btn--gold c-menu__apply" onClick={() => { setOpen(false); forms.open("admission"); }}>
            Apply {school.admissionsOpen}
          </button>
        </nav>
        <div className="c-menu__login">
          <Link href="/c/student" className="c-btn c-btn--line" onClick={() => setOpen(false)}>
            <Icon name="user" size={16} /> {studentLogin.label}
          </Link>
          <Link href="/c/teacher" className="c-btn c-btn--line" onClick={() => setOpen(false)}>
            {staffLogin.label}
          </Link>
        </div>
        <p className="c-menu__foot">
          {school.address.line1}, {school.address.line2}
          <br />
          {school.phones[0]} · {school.email}
        </p>
      </div>
    </>
  );
}
