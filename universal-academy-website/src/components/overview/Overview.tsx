"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import clsx from "clsx";
import { img, brand } from "@/content/media";
import { school } from "@/content/school";
import { alumniHref, CONCEPT_META, type Concept } from "@/lib/concept";
import { brandV2 } from "@/content/brand";

export type SampleLogins = Record<"student" | "staff" | "alumni" | "admin", { who: string; fields: [string, string][] }>;

type Dir = {
  href: string;
  key: "A" | "B" | "C";
  name: string;
  line: string;
  image: string;
  font: string;
  tint: string;
  accent: string;
  borrowed: string[];
};

const DIRS: Dir[] = [
  {
    href: "/a",
    key: "A",
    name: "Rooted in the Doon",
    line: "A day in the valley. Ride through a 3D model of the campus from dawn to dusk.",
    image: "campus-main",
    font: "var(--font-petrona)",
    tint: "linear-gradient(180deg, rgba(23,63,48,.15) 0%, rgba(23,63,48,.55) 55%, rgba(12,30,22,.92) 100%)",
    accent: "#9DB7C0",
    borrowed: ["Zlín · 3D campus ride", "Westbourne · pill nav, stage list", "Likova · grid lines"],
  },
  {
    href: "/b",
    key: "B",
    name: "Every Week Is a Story",
    line: "Loud, quick and full of students. Each week plays as a 60-second episode.",
    image: "kg-hands",
    font: "var(--font-bricolage)",
    tint: "linear-gradient(180deg, rgba(1,131,73,.1) 0%, rgba(1,131,73,.55) 55%, rgba(6,40,24,.94) 100%)",
    accent: "#FFC93C",
    borrowed: ["DSTU · ruler slider", "Westbourne · play pill", "Zlín · stripe preloader"],
  },
  {
    href: "/c",
    key: "C",
    name: "The Greenwood Standard",
    line: "Established and assured. Gold lines, honours boards and the school's story since 2013.",
    image: "stage-fire",
    font: "var(--font-cormorant)",
    tint: "linear-gradient(180deg, rgba(10,46,34,.2) 0%, rgba(10,46,34,.6) 55%, rgba(6,24,18,.95) 100%)",
    accent: "#E2C27F",
    borrowed: ["Likova · stacked sections", "DSTU · portrait cloud, year ruler", "Zlín · 3D crest"],
  },
];

/** The two finals: the main cards at the top. */
const FINALS: { c: "d" | "e"; line: string; image: string; tint: string; accent: string }[] = [
  {
    c: "d",
    line: "A blend of A and B: the calm of the valley with the energy of a school week. Built for parents who want answers fast.",
    image: "campus-main",
    tint: "linear-gradient(180deg, rgba(23,63,48,.1) 0%, rgba(23,63,48,.6) 55%, rgba(8,26,19,.94) 100%)",
    accent: "#F2A65A",
  },
  {
    c: "e",
    line: "A new concept shaped like an open book: Greenwood's school life page by page, in green and orange.",
    image: "kg-hands",
    tint: "linear-gradient(180deg, rgba(0,112,70,.1) 0%, rgba(0,80,50,.6) 55%, rgba(4,36,22,.94) 100%)",
    accent: brandV2.colors.orange,
  },
];
const FINAL_PAGES = ["admissions", "sports", "transport", "disclosure"] as const;
const FINAL_LABEL: Record<(typeof FINAL_PAGES)[number], string> = { admissions: "Admissions", sports: "Sports", transport: "Transport", disclosure: "Disclosure" };

/** Every part of one concept's site. The alumni link tells the shared alumni area which concept to return to. */
const parts = (c: Concept) => [
  { label: "Student", href: `/${c}/student` },
  { label: "Staff · LMS", href: `/${c}/teacher` },
  { label: "Alumni", href: alumniHref(c) },
];

export default function Overview({ logins }: { logins: SampleLogins }) {
  const [active, setActive] = useState<number | null>(null);
  const reduce = useReducedMotion();

  return (
    <main className="relative flex min-h-dvh flex-col bg-[#0c1210] text-white">
      <header
        className="relative z-10 flex flex-wrap items-center justify-between gap-4 py-5"
        style={{ paddingLeft: "max(20px, env(safe-area-inset-left))", paddingRight: "max(20px, env(safe-area-inset-right))" }}
      >
        <div className="flex items-center gap-3">
          <Image src={brand.crest.src} width={40} height={42} alt={`${school.name} crest`} priority />
          <div className="leading-tight">
            <p className="text-[15px] font-semibold tracking-wide">{school.fullName}</p>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/55">Website redesign · demo</p>
          </div>
        </div>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/55">Two finals · three earlier directions</p>
      </header>

      <section
        aria-label="The two final concepts"
        className="grid gap-3 pb-6 lg:grid-cols-2"
        style={{ paddingLeft: "max(12px, env(safe-area-inset-left))", paddingRight: "max(12px, env(safe-area-inset-right))" }}
      >
        {FINALS.map((f, i) => {
          const meta = CONCEPT_META[f.c];
          const m = img(f.image);
          return (
            <motion.article
              key={f.c}
              className="relative min-h-[max(56vh,520px)] overflow-hidden rounded-[22px]"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.1 * i, ease: [0.22, 1, 0.36, 1] }}
            >
              <Image src={m.src} alt={m.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" priority />
              <div className="absolute inset-0" style={{ background: f.tint }} />
              <div className="absolute left-5 top-5 flex items-center gap-2 lg:left-7 lg:top-7">
                <span className="grid size-10 place-items-center rounded-full font-mono text-sm ring-1 ring-white/40 backdrop-blur-sm" style={{ color: f.accent }}>
                  {meta.key}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/80">{meta.label.split(" · ")[0]}</span>
              </div>
              <div className="absolute inset-x-5 bottom-6 flex flex-col gap-4 lg:inset-x-7 lg:bottom-8">
                <h2 className="max-w-[14ch] text-[clamp(38px,4.6vw,72px)] font-semibold leading-[0.95]" style={{ fontFamily: f.c === "d" ? "var(--font-petrona)" : "var(--font-cormorant)" }}>
                  {meta.name}
                </h2>
                <p className="max-w-[48ch] text-[15px] leading-relaxed text-white/85">{f.line}</p>
                <Link href={`/${f.c}`} className="inline-flex w-fit items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#10241A]" style={{ background: f.accent }}>
                  Open {meta.name} <span aria-hidden>→</span>
                </Link>
                <nav aria-label={`${meta.name}: key pages`} className="flex flex-wrap gap-1.5">
                  {FINAL_PAGES.map((k) => (
                    <Link
                      key={k}
                      href={`/${f.c}/${k}`}
                      className="rounded-full bg-black/35 px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-white/90 ring-1 ring-white/25 backdrop-blur-sm transition-colors hover:bg-white hover:text-[#10241A]"
                    >
                      {FINAL_LABEL[k]}
                    </Link>
                  ))}
                </nav>
              </div>
            </motion.article>
          );
        })}
      </section>

      <section
        aria-label="Staff admin"
        className="pb-6"
        style={{ paddingLeft: "max(12px, env(safe-area-inset-left))", paddingRight: "max(12px, env(safe-area-inset-right))" }}
      >
        <Link
          href="/admin"
          className="group flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[22px] px-5 py-5 ring-1 ring-white/12 transition-colors hover:ring-white/30 lg:px-7"
          style={{ background: "radial-gradient(60% 160% at 0% 0%, rgba(0,112,70,.45), transparent 60%), radial-gradient(40% 140% at 100% 100%, rgba(253,76,14,.25), transparent 60%), #06140f" }}
        >
          <Image src={brandV2.logo.mark} alt="" width={40} height={44} unoptimized />
          <div className="min-w-[240px] flex-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#ECBD80]">For the school office</span>
            <h2 className="text-[19px] font-semibold">Staff admin</h2>
            <p className="max-w-[70ch] text-[14px] text-white/70">Upload the CISCE documents, post notices and events, edit this week at school and approve student posts. Everything saved there shows on both final sites straight away.</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#10241A] transition-transform group-hover:translate-x-1">
            Open the admin <span aria-hidden>→</span>
          </span>
        </Link>
      </section>

      <h2
        className="pb-3 pt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-white/55"
        style={{ paddingLeft: "max(20px, env(safe-area-inset-left))", paddingRight: "max(20px, env(safe-area-inset-right))" }}
      >
        Earlier directions
      </h2>

      <section
        className="flex flex-1 flex-col gap-3 pb-20 lg:flex-row lg:pb-6"
        style={{ paddingLeft: "max(12px, env(safe-area-inset-left))", paddingRight: "max(12px, env(safe-area-inset-right))" }}
        onMouseLeave={() => setActive(null)}
      >
        {DIRS.map((d, i) => {
          const m = img(d.image);
          const isActive = active === i;
          return (
            <motion.div
              key={d.key}
              className="relative min-h-[max(50vh,440px)] overflow-hidden rounded-[22px] lg:min-h-[440px]"
              initial={{ opacity: 0, y: 40, clipPath: "inset(20% 0% 0% 0% round 22px)" }}
              animate={{
                opacity: 1,
                y: 0,
                clipPath: "inset(0% 0% 0% 0% round 22px)",
                flexGrow: active === null ? 1 : isActive ? 1.9 : 0.75,
              }}
              transition={{ duration: reduce ? 0 : 1.1, delay: reduce ? 0 : 0.12 * i, ease: [0.22, 1, 0.36, 1], flexGrow: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } }}
              style={{ flexBasis: 0 }}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
            >
              <Link href={d.href} className="group absolute inset-0 block focus-visible:outline-offset-[-4px]" aria-label={`Open direction ${d.key}: ${d.name}`}>
                <motion.div
                  className="absolute inset-0"
                  animate={{ scale: isActive ? 1.06 : 1.0 }}
                  transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Image src={m.src} alt={m.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" priority={i === 0} />
                </motion.div>
                <div className="absolute inset-0" style={{ background: d.tint }} />
                {/* faint vertical grid lines, borrowed from Likova */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-[0.12]"
                  style={{ backgroundImage: "linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "25% 100%" }}
                />

                <div className="absolute left-5 top-5 flex items-center gap-2 lg:left-7 lg:top-7">
                  <span className="grid size-10 place-items-center rounded-full font-mono text-sm ring-1 ring-white/40 backdrop-blur-sm" style={{ color: d.accent }}>
                    {d.key}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/70">Direction {d.key}</span>
                </div>

                <div className="absolute inset-x-5 bottom-6 flex flex-col gap-4 lg:inset-x-7 lg:bottom-8">
                  <h3
                    className="max-w-[14ch] text-[clamp(32px,3.6vw,60px)] leading-[0.95]"
                    style={{ fontFamily: d.font, fontWeight: d.key === "B" ? 800 : d.key === "A" ? 300 : 600, letterSpacing: d.key === "B" ? "-0.03em" : "-0.01em" }}
                  >
                    {d.name}
                  </h3>
                  <p className="max-w-[44ch] text-[15px] leading-relaxed text-white/85">{d.line}</p>
                  <motion.ul
                    className="flex flex-wrap gap-2"
                    animate={{ opacity: active === null || isActive ? 1 : 0.0, y: active === null || isActive ? 0 : 8 }}
                    transition={{ duration: 0.45 }}
                  >
                    {d.borrowed.map((b) => (
                      <li key={b} className="rounded-full bg-white/10 px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-white/85 ring-1 ring-white/20 backdrop-blur-sm">
                        {b}
                      </li>
                    ))}
                  </motion.ul>
                  <span
                    className={clsx(
                      "inline-flex w-fit items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#10241A] transition-transform duration-500 group-hover:translate-x-1",
                    )}
                    style={{ background: d.accent }}
                  >
                    Open direction {d.key} <span aria-hidden>→</span>
                  </span>
                </div>
              </Link>
              <nav aria-label={`Direction ${d.key}: every part`} className="absolute right-4 top-5 z-10 flex flex-wrap justify-end gap-1.5 lg:right-6 lg:top-7">
                {parts(d.href.slice(1) as Concept).map((p) => (
                  <Link
                    key={p.label}
                    href={p.href}
                    className="rounded-full bg-black/35 px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-white/90 ring-1 ring-white/25 backdrop-blur-sm transition-colors hover:bg-white hover:text-[#10241A]"
                  >
                    {p.label}
                  </Link>
                ))}
              </nav>
            </motion.div>
          );
        })}
      </section>

      {/* One place to start: every concept is a full site (home, student, staff, alumni); these logins work in all of them. D and E send sign-in to A's and B's portals for now. */}
      <section
        aria-labelledby="ov-logins"
        className="pb-4"
        style={{ paddingLeft: "max(12px, env(safe-area-inset-left))", paddingRight: "max(12px, env(safe-area-inset-right))" }}
      >
        <div
          className="grid gap-4 rounded-[22px] px-5 py-5 ring-1 ring-white/12 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] lg:items-center lg:px-7"
          style={{ background: "radial-gradient(60% 140% at 0% 0%, rgba(211,149,80,.18), transparent 60%), radial-gradient(50% 120% at 100% 100%, rgba(1,131,73,.28), transparent 60%), #06140f" }}
        >
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#ECBD80]">Every concept is a complete site</span>
            <h2 id="ov-logins" className="text-[19px] font-semibold">
              Sample logins
            </h2>
            <p className="text-[14px] text-white/70">
              Home → sign in → dashboard → classroom → alumni, and back, all inside one direction. Each sign-in page also has a one-click “Use sample” button. Fictional people and data.
            </p>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(
              [
                ["student", "Students & parents"],
                ["staff", "Staff · classroom"],
                ["alumni", "Alumni portal"],
                ["admin", "Staff admin · CMS"],
              ] as const
            ).map(([k, label]) => (
              <div key={k} className="flex h-full flex-col gap-2 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10">
                <dt className="flex flex-col">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-white/55">{label}</span>
                  <span className="text-[15px] font-semibold">{logins[k].who}</span>
                </dt>
                {logins[k].fields.map(([f, v]) => (
                  <dd key={f} className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="text-white/60">{f}</span>
                    <code className="select-all break-all rounded bg-black/30 px-1.5 py-0.5 text-right font-mono text-[12.5px] text-[#ECBD80]">{v}</code>
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </div>
      </section>

      <p
        className="pb-24 text-center font-mono text-[10.5px] uppercase tracking-[0.12em] text-white/45 lg:pb-5"
        style={{ paddingLeft: "max(20px, env(safe-area-inset-left))", paddingRight: "max(20px, env(safe-area-inset-right))" }}
      >
        Local demo · photos and figures from the school · items marked “Placeholder”, “Sample” or “To confirm” await the school
      </p>
    </main>
  );
}
