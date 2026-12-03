"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import { signOut } from "@/app/alumni/actions";
import { brand } from "@/content/media";
import { school } from "@/content/school";
import Avatar from "../Avatar";
import Icon, { type IconName } from "../icons";
import Cursor from "@/components/shared/cursor/Cursor";
import Palette, { KeyHint, PaletteButton, type PaletteItem } from "./Palette";
import { conceptHome, type Concept } from "@/lib/concept";

type Item = { href: string; label: string; icon: IconName; tab?: boolean };

const NAV: Item[] = [
  { href: "/alumni/portal", label: "Home", icon: "home", tab: true },
  { href: "/alumni/portal/directory", label: "Directory", icon: "users", tab: true },
  { href: "/alumni/portal/batch", label: "Batches", icon: "grid" },
  { href: "/alumni/portal/events", label: "Events", icon: "calendar", tab: true },
  { href: "/alumni/portal/jobs", label: "Jobs & internships", icon: "briefcase", tab: true },
  { href: "/alumni/portal/mentoring", label: "Mentoring", icon: "hands" },
  { href: "/alumni/portal/newsletter", label: "Newsletter", icon: "mail" },
  { href: "/alumni/portal/gallery", label: "Gallery", icon: "image" },
  { href: "/alumni/portal/me", label: "My profile", icon: "user" },
];

/** Shared cursor engine, skin A: buttons lean toward the pointer, tiles get --mx/--my for their spotlight. */
const MAGNETIC = ".al-btn:not(.al-btn--block), .ob-round, .ob-iconbtn, .ob-node, .ob-core, .al-side__search";
const SPOT = ".ob-tile, .al-glass";
const LABELS = { ".ob-job__a": "Open", ".ob-memory__img": "Album" };

function isActive(path: string, href: string) {
  return href === "/alumni/portal" ? path === href : path === href || path.startsWith(`${href}/`);
}

export default function Shell({ user, concept, palette, children }: { user: { id: string; name: string; batch: number }; concept: Concept | null; palette: PaletteItem[]; children: ReactNode }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const moreBtn = useRef<HTMLButtonElement>(null);
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    // Close the "More" sheet on navigation (state adjusted during render, no effect needed).
    setLastPath(path);
    setMore(false);
  }

  useEffect(() => {
    if (!more) return;
    sheet.current?.querySelector<HTMLElement>("a, button")?.focus();
    const btn = moreBtn.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMore(false);
        btn?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [more]);

  const first = user.name.split(" ")[0];
  const moreActive = NAV.filter((n) => !n.tab).some((n) => isActive(path, n.href));

  return (
    <div className="al-shell">
      <aside className="al-side" aria-label="Portal">
        <Link href="/alumni" className="al-brand">
          <Image src={brand.crest.src} width={30} height={31} alt="" />
          <span>
            <b>{school.short} Alumni</b>
            <small>Portal · demo</small>
          </span>
        </Link>
        <Link href="/alumni/portal/me" className="al-side__me">
          <Avatar id={user.id} name={user.name} size={38} ring />
          <span>
            <b>{user.name}</b>
            <small>Class of {user.batch}</small>
          </span>
        </Link>
        <PaletteButton className="al-side__search">
          <Icon name="search" size={17} />
          <span>Search</span>
          <KeyHint />
        </PaletteButton>
        <nav aria-label="Portal sections">
          <ul className="al-side__nav">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className={clsx(isActive(path, n.href) && "is-on")} aria-current={isActive(path, n.href) ? "page" : undefined}>
                  <Icon name={n.icon} size={19} />
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="al-side__foot">
          <Link href="/alumni" className="al-side__link">
            <Icon name="globe" size={17} /> Public alumni page
          </Link>
          <Link href={conceptHome(concept)} className="al-side__link">
            <Icon name="home" size={17} /> {concept ? "School website" : "All three directions"}
          </Link>
          <form action={signOut}>
            <button className="al-side__link">
              <Icon name="logout" size={17} /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <header className="al-mtop">
        <Link href="/alumni/portal" className="al-brand">
          <Image src={brand.crest.src} width={28} height={29} alt="" />
          <span>
            <b>{school.short} Alumni</b>
          </span>
        </Link>
        <div className="al-mtop__end">
          <PaletteButton className="al-mtop__search" label="Search the network" />
          <Link href="/alumni/portal/me" className="al-mtop__me" aria-label={`My profile, ${user.name}`}>
            <span className="al-mono al-dim">Hi, {first}</span>
            <Avatar id={user.id} name={user.name} size={34} ring />
          </Link>
        </div>
      </header>

      <div className="al-main" id="al-main">
        {children}
      </div>

      <Palette items={palette} />
      <Cursor skin="a" magnetic={MAGNETIC} spot={SPOT} labels={LABELS} />

      <nav className="al-tabbar" aria-label="Portal sections">
        {NAV.filter((n) => n.tab).map((n) => (
          <Link key={n.href} href={n.href} className={clsx(isActive(path, n.href) && "is-on")} aria-current={isActive(path, n.href) ? "page" : undefined}>
            <Icon name={n.icon} size={21} />
            <span>{n.label.split(" ")[0]}</span>
          </Link>
        ))}
        <button ref={moreBtn} type="button" className={clsx((more || moreActive) && "is-on")} aria-expanded={more} aria-controls="al-more" onClick={() => setMore((m) => !m)}>
          <Icon name="more" size={21} strokeWidth={3} />
          <span>More</span>
        </button>
      </nav>

      {more && (
        <>
          <button type="button" className="al-scrim" aria-label="Close menu" onClick={() => setMore(false)} />
          <div className="al-sheet" id="al-more" ref={sheet} role="dialog" aria-modal="true" aria-label="More sections">
            <ul>
              {NAV.filter((n) => !n.tab).map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className={clsx(isActive(path, n.href) && "is-on")} aria-current={isActive(path, n.href) ? "page" : undefined}>
                    <Icon name={n.icon} size={20} /> {n.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/alumni">
                  <Icon name="globe" size={20} /> Public alumni page
                </Link>
              </li>
              <li>
                <Link href={conceptHome(concept)}>
                  <Icon name="home" size={20} /> {concept ? "School website" : "All three directions"}
                </Link>
              </li>
              <li>
                <form action={signOut}>
                  <button>
                    <Icon name="logout" size={20} /> Sign out
                  </button>
                </form>
              </li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
