"use client";

import Link from "next/link";
import { useRef } from "react";
import { ToConfirm } from "@/components/r2";
import { useCms } from "@/components/cms/CmsProvider";
import { credentialById } from "@/content/r2/credentials";
import { history, results, school, stats } from "@/content/school";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { watch } from "./inview";
import Counter from "./Counter";
import { IArrow } from "./icons";

const LABS = ["Physics", "Chemistry", "Biology", `Computer · ${stats.computers.value} PCs`];
const GROUPS = [
  { k: "PGT", n: 1, words: "Post-graduate teachers", where: "Senior secondary, Classes XI–XII", cls: "a" },
  { k: "TGT", n: 1, words: "Trained graduate teachers", where: "Middle and secondary, Classes VI–X", cls: "b" },
  { k: "PRT", n: 1, words: "Primary teachers", where: "Playgroup to Class V", cls: "c" },
];
const RING = 2 * Math.PI * 44;

/** A tiny person: head and shoulders. */
function Person({ className = "" }: { className?: string }) {
  return (
    <svg className={`kp ${className}`} viewBox="0 0 20 24" aria-hidden>
      <circle cx="10" cy="7" r="4.6" />
      <path d="M2 23c0-5 3.6-8.4 8-8.4s8 3.4 8 8.4z" />
    </svg>
  );
}

/** A pass-rate ring. `pct` null = not published yet: an empty ring, a dash and a placeholder badge. */
function Ring({ pct, label, sub }: { pct: number | null; label: string; sub: string }) {
  return (
    <div className="kring">
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="44" className="kring__bg" />
        <circle cx="50" cy="50" r="44" className="kring__fg" strokeDasharray={RING} strokeDashoffset={RING * (1 - (pct ?? 0) / 100)} transform="rotate(-90 50 50)" />
      </svg>
      <b>{pct === null ? "—" : `${pct}%`}</b>
      <span>{label}</span>
      <small>{sub} {pct === null && <ToConfirm status="placeholder" />}</small>
    </div>
  );
}

/**
 * "The numbers, plainly": each figure is drawn and explained in a plain line, and animates once when it scrolls in.
 * Page motif: every tile is a page with a folded corner. Final states are in the HTML; motion is added after mount.
 */
export default function Kpis() {
  const root = useRef<HTMLDivElement>(null);
  const liveCreds = useCms()?.credentials;
  const ratio = liveCreds?.find((c) => c.id === "ratio") ?? credentialById("ratio")!;
  // Greenwood has not published its ratio: until the school confirms one, the desks stay empty and the figure is a dash.
  const known = ratio.status === "real" && /^\d+\s*:\s*\d+$/.test(ratio.value);
  const pupils = known ? Number(ratio.value.split(":")[1]) || 0 : 0;
  const total = GROUPS.reduce((s, g) => s + g.n, 0);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const r = root.current!;
      const stops: (() => void)[] = [];
      const CLR = "opacity,visibility,transform,scale,x,y";
      /** Each figure is drawn once when its tile scrolls in; the natural (final) state is always restored. */
      const on = (sel: string, from: gsap.TweenVars, to: gsap.TweenVars, trigger: string) => {
        const els = gsap.utils.toArray<Element>(sel, r);
        if (!els.length) return;
        const done = () => {
          gsap.killTweensOf(els);
          gsap.set(els, { clearProps: CLR });
        };
        stops.push(watch(r.querySelector(trigger), { prepare: () => void gsap.set(els, from), play: () => void gsap.to(els, { ...to, onComplete: done }), finish: done }));
      };
      on(".kpup", { scale: 0, opacity: 0, transformOrigin: "50% 100%" }, { scale: 1, opacity: 1, duration: 0.45, ease: "power3.out", stagger: { each: 0.03, from: "start" } }, ".k--ratio");
      on(".kteacher", { scale: 0.4, opacity: 0, transformOrigin: "50% 100%" }, { scale: 1, opacity: 1, duration: 0.7, ease: "power3.out" }, ".k--ratio");
      on(".kseg", { scaleX: 0 }, { scaleX: 1, duration: 1, ease: "power3.out", stagger: 0.18 }, ".k--teachers");
      on(".kgrp", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.12 }, ".k--teachers");
      on(".kcell", { opacity: 0.12, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: "power2.out", stagger: { each: 0.018, from: "start" } }, ".k--rooms");
      on(".klabt", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: "power3.out", stagger: 0.07 }, ".k--labs");
      on(".ktl__line i", { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: "power2.inOut" }, ".k--years");
      on(".kms", { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.14 }, ".k--years");
      on(".kshape", { scale: 0.5, opacity: 0, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1, duration: 0.9, ease: "power3.out", stagger: 0.2 }, ".k--campus");
      gsap.utils.toArray<SVGCircleElement>(".kring__fg", r).forEach((c) => {
        const to = Number(c.getAttribute("stroke-dashoffset"));
        const done = () => {
          gsap.killTweensOf(c);
          gsap.set(c, { clearProps: "strokeDashoffset" });
        };
        stops.push(watch(c, { prepare: () => void gsap.set(c, { strokeDashoffset: RING }), play: () => void gsap.to(c, { strokeDashoffset: to, duration: 1.4, ease: "power3.out", onComplete: done }), finish: done }));
      });
      return () => stops.forEach((x) => x());
    },
    { scope: root },
  );

  return (
    <div ref={root} className="kpis">
      {/* 1 · ratio, as a tiny classroom */}
      <article className="k k--ratio" data-r>
        <p className="e-label">Student–teacher ratio</p>
        <div className="kclass" role="img" aria-label={known ? `A classroom: one teacher at the board, ${pupils} pupils at their desks` : "A classroom: one teacher at the board and empty desks, waiting for the school's figure"}>
          <div className="kclass__board"><i /><i /><i /></div>
          <div className="kclass__row">
            <Person className="kteacher" />
            <div className="kclass__desks">
              {Array.from({ length: pupils }, (_, i) => (
                <Person key={i} className="kpup" />
              ))}
              {Array.from({ length: known ? 5 : 30 }, (_, i) => (
                <Person key={`x${i}`} className="kpup--ghost" />
              ))}
            </div>
          </div>
        </div>
        <p className="k__big">{known ? ratio.value : "—"}</p>
        <p className="k__line">{known ? `One teacher for every ${pupils} pupils.` : "The measured ratio is to come from the school."}</p>
        <p className="k__d">{known ? "Each figure is a pupil at a desk." : "The desks fill in once the school shares its figure."} <ToConfirm status={known ? ratio.status : "placeholder"} /></p>
      </article>

      {/* 2 · teachers, in three groups */}
      <article className="k k--teachers" data-r>
        <p className="e-label">Teachers <ToConfirm status="placeholder" /></p>
        <p className="k__big">—</p>
        <p className="k__line">Teacher numbers, in three groups by the classes they teach, are to come from the school.</p>
        <ul className="kgrps">
          {GROUPS.map((g) => (
            <li key={g.k} className="kgrp">
              <span className={`kgrp__ico kseg--${g.cls}`}><Person /></span>
              <b>—</b>
              <span className="kgrp__t"><strong>{g.k}</strong> {g.words}</span>
              <small>{g.where}</small>
            </li>
          ))}
        </ul>
        <div className="kbar" role="img" aria-label="Teacher numbers to come from the school">
          {GROUPS.map((g) => (
            <span key={g.k} className={`kseg kseg--${g.cls}`} style={{ flexGrow: g.n / total }} />
          ))}
        </div>
      </article>

      {/* 3 · classrooms */}
      <article className="k k--rooms" data-r>
        <p className="e-label">Classrooms</p>
        <p className="k__big"><Counter value={stats.classrooms.value} /></p>
        <p className="k__line">Each square is one classroom.</p>
        <div className="kcells" aria-hidden>
          {Array.from({ length: stats.classrooms.value }, (_, i) => (
            <i key={i} className="kcell" />
          ))}
        </div>
        <p className="k__d">{stats.classrooms.detail}.</p>
      </article>

      {/* 4 · labs */}
      <article className="k k--labs" data-r>
        <p className="e-label">Labs</p>
        <p className="k__big"><Counter value={stats.labs.value} /></p>
        <p className="k__line">{stats.labs.detail}, plus an Activity Room.</p>
        <ul className="klabs">
          {LABS.map((l, i) => (
            <li key={l} className="klabt"><span>{String(i + 1).padStart(2, "0")}</span><b>{l}</b></li>
          ))}
        </ul>
      </article>

      {/* 5 · campus, one area drawn two ways */}
      <article className="k k--campus" data-r>
        <p className="e-label">Campus</p>
        <p className="k__big"><Counter value={stats.campus.value} /><small> {stats.campus.unit}</small></p>
        <p className="k__line">{stats.campus.value} acres at Mothrowala, about 20,000 m². The same area, in two shapes:</p>
        <div className="kshapes" aria-hidden>
          <figure className="kshape"><span className="kshape__sq" /><figcaption>142 m × 142 m</figcaption></figure>
          <figure className="kshape"><span className="kshape__rc" /><figcaption>184 m × 110 m</figcaption></figure>
        </div>
      </article>

      {/* 6 · years since April 2013, real milestones */}
      <article className="k k--years" data-r>
        <p className="e-label">Years</p>
        <p className="k__big"><Counter value={school.yearsOfExcellence} /></p>
        <p className="k__line">{school.yearsOfExcellence} years since the doors opened in {school.founded.month} {school.founded.year}.</p>
        <ol className="ktl">
          <li className="ktl__line" aria-hidden><i /></li>
          {history.map((h) => (
            <li key={h.year} className="kms">
              <b>{h.year}</b>
              <strong>{h.title}</strong>
              <small>{h.body}</small>
              <ToConfirm status={h.status} />
            </li>
          ))}
        </ol>
      </article>

      {/* 7 · board results */}
      <Link href="/e#results" className="k k--pass" data-r>
        <p className="e-label">Board results</p>
        <p className="k__line">Pass rates in the {school.boardExams} examinations ({school.board}).</p>
        <div className="krings">
          <Ring pct={null} label="ICSE · Class X" sub="To come from the school" />
          <Ring pct={null} label="ISC · Class XII" sub="To come from the school" />
        </div>
        <p className="k__d">{results.source}. <span className="k__go">See highlights <IArrow size={16} /></span></p>
      </Link>
    </div>
  );
}
