"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLenis } from "@/components/shared/SmoothScroll";
import SignInMenu from "@/components/shared/signin/SignInMenu";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { brandV2 } from "@/content/brand";
import { school } from "@/content/school";
import { alumniHref } from "@/lib/concept";
import { IArrow, IClose, IMenu, IPhone, IUser } from "./icons";
import { NAV } from "./nav";

/** Sticky header: new logo, nav, sign-in, Apply. On phones the nav lives in a full sheet. */
export default function Header() {
  const [open, setOpen] = useState(false);
  const forms = useForms();
  const path = usePathname();
  const s = brandV2.size.horizontal;
  const [shrunk, setShrunk] = useState(false);
  const lenis = useLenis();

  useEffect(() => {
    let raf = 0;
    const on = () => {
      raf = 0;
      setShrunk(window.scrollY > 48);
    };
    const h = () => {
      if (!raf) raf = requestAnimationFrame(on);
    };
    on();
    window.addEventListener("scroll", h, { passive: true });
    return () => {
      window.removeEventListener("scroll", h);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => {
      document.documentElement.style.overflow = "";
      lenis?.start();
      window.removeEventListener("keydown", k);
    };
  }, [open, lenis]);

  const cur = (href: string) => (href.startsWith("/e/") && path.startsWith(href) ? "page" : undefined);

  return (
    <>
    <header className="e-header" data-shrunk={shrunk ? "" : undefined}>
      <div className="e-header__in">
        <Link href="/e" className="e-header__logo" aria-label={`${school.fullName}, home`}>
          <Image className="logo-full" src={brandV2.logo.horizontal} alt="" width={s.width} height={s.height} unoptimized priority />
          <Image className="logo-short" src={brandV2.logo.uad} alt="" width={brandV2.size.uad.width} height={brandV2.size.uad.height} unoptimized priority />
        </Link>
        <nav className="e-nav" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.label} href={n.href} aria-current={cur(n.href)}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="e-header__act">
          <span className="e-signin">
            <SignInMenu dir={"e" as unknown as "a"} className="e-btn e-btn--quiet" label="Sign in">
              <IUser size={18} /> Sign in
            </SignInMenu>
          </span>
          <button type="button" className="e-btn e-btn--orange e-header__apply" onClick={() => forms.open("admission")}>
            Apply <span className="e-hide-s">now</span>
          </button>
          <button type="button" className="e-burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <IMenu size={24} />
          </button>
        </div>
      </div>
    </header>

      {open && (
        <div className="e-sheet" data-lenis-prevent role="dialog" aria-modal="true" aria-label="Menu">
          <div className="e-sheet__top">
            <Image src={brandV2.logo.horizontal} alt={school.fullName} width={s.width} height={s.height} unoptimized className="e-sheet__logo" />
            <button type="button" className="e-burger" aria-label="Close menu" onClick={() => setOpen(false)}>
              <IClose size={24} />
            </button>
          </div>
          <nav className="e-sheet__nav" aria-label="Menu">
            {NAV.map((n, i) => (
              <Link key={n.label} href={n.href} onClick={() => setOpen(false)} style={{ ["--i" as string]: i }}>
                {n.label} <IArrow size={20} />
              </Link>
            ))}
          </nav>
          <div className="e-sheet__bot">
            <p className="e-label">Sign in as</p>
            <div className="e-sheet__sign">
              <Link href="/e/student">Students &amp; parents</Link>
              <Link href="/e/teacher">Staff</Link>
              <a href={alumniHref("e", "/alumni/login")}>Alumni</a>
            </div>
            <button
              type="button"
              className="e-btn e-btn--orange e-btn--wide"
              onClick={() => {
                setOpen(false);
                forms.open("admission");
              }}
            >
              Apply for {school.admissionsOpen}
            </button>
            <a className="e-btn e-btn--ghost e-btn--wide" href={`tel:${school.phones[0].replace(/\s/g, "")}`}>
              <IPhone size={18} /> {school.phones[0]}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
