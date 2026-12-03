"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import { history, results, school, stats } from "@/content/school";
import { useCms } from "@/components/cms/CmsProvider";
import { credentialById } from "@/content/r2/credentials";
import ToConfirm from "@/components/r2/ToConfirm";
import CountUp from "./CountUp";

/** Adds `is-in` once when the grid scrolls into view, so every visual below can animate from its empty state. */
function useIn() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = window.setTimeout(() => setOn(true), 0);
      return () => window.clearTimeout(t);
    }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setOn(true), io.disconnect()), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, on] as const;
}

const C = 2 * Math.PI * 46;
/** A pass-rate ring. Without a published figure (`pct` null) it stays empty and shows a dash. */
function Ring({ pct, label, sub, mark }: { pct: number | null; label: string; sub: string; mark?: ReactNode }) {
  return (
    <div className="d-k-ring">
      <div className="d-k-ring__c">
        <svg viewBox="0 0 112 112" aria-hidden>
          <circle cx="56" cy="56" r="46" className="d-k-ring__bg" />
          <circle cx="56" cy="56" r="46" className="d-k-ring__fg" style={{ ["--c" as string]: C, ["--to" as string]: C * (1 - (pct ?? 0) / 100) }} />
        </svg>
        <b>{pct === null ? "—" : <CountUp to={pct} decimals={pct % 1 ? 2 : 0} suffix="%" />}</b>
      </div>
      <span>{label}</span>
      <small>{sub} {mark}</small>
    </div>
  );
}

const LABS = [
  { n: "Physics", g: <><circle cx="12" cy="12" r="2" /><ellipse cx="12" cy="12" rx="9" ry="3.6" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" /></> },
  { n: "Chemistry", g: <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8" /> },
  { n: "Biology", g: <path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14ZM5 19l8-8" /> },
  { n: `Computer · ${stats.computers.value} PCs`, g: <path d="M4 5h16v11H4ZM9 20h6M12 16v4M8 10l2 2-2 2M12 14h4" /> },
];

const ROLES = [
  { k: "PGT", v: 0, who: "Senior secondary", cls: "Classes XI–XII", g: <path d="M2 9l10-5 10 5-10 5ZM6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5" /> },
  { k: "TGT", v: 0, who: "Middle and secondary", cls: "Classes VI–X", g: <path d="M4 5a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2ZM4 20a2 2 0 0 0 2 2h12" /> },
  { k: "PRT", v: 0, who: "Primary", cls: "Classes I–V", g: <path d="M4 20l4-1 11-11-3-3L5 16ZM14 7l3 3" /> },
];

/** "Honest numbers", shown instead of printed. Real figures only; unconfirmed ones carry the quiet mark. */
export default function Kpis() {
  const [ref, on] = useIn();
  const liveCreds = useCms()?.credentials;
  const ratio = liveCreds?.find((c) => c.id === "ratio") ?? credentialById("ratio")!;
  // the school has not published a ratio: until a confirmed one arrives, the room is an illustration, not a count
  const ratioKnown = ratio.status === "real" && Number(ratio.value.split(":")[1]) > 0;
  const pupils = ratioKnown ? Math.min(30, Math.max(1, Number(ratio.value.split(":")[1]))) : 20;
  const passRates = results.glance.filter((g) => /pass rate/i.test(g.label)).slice(0, 2);
  const perWing = Math.ceil(stats.classrooms.value / 2);
  // campus (acres) against a football pitch: the pitch is drawn to scale inside the campus
  const pitch = 7140;
  const campusM2 = stats.campus.value * 4046.86;
  const sc = Math.min(1, Math.sqrt(pitch / campusM2));
  const miles = history.filter((h) => Number(h.year) <= 2026);
  return (
    <div ref={ref} className={clsx("d-kpis", on && "is-in")}>
      <article className="d-k d-k--rings">
        <h3>Board results</h3>
        <div className="d-k-rings">
          {passRates.map((g) => {
            const n = parseFloat(g.value);
            return <Ring key={g.label} pct={Number.isFinite(n) ? n : null} label={g.label} sub={g.note} mark={<ToConfirm status={g.status} className="d-tag" />} />;
          })}
        </div>
      </article>

      <article className="d-k d-k--ratio">
        <h3>Student–teacher ratio <ToConfirm status={ratioKnown ? "real" : "placeholder"} className="d-tag" /></h3>
        <p className="d-k__big">{ratioKnown ? ratio.value : "—"}</p>
        <svg viewBox="0 0 300 200" className="d-q-room" role="img" aria-label={ratioKnown ? `A classroom: one teacher at the board and ${pupils} pupils seated at their desks` : "An illustrated classroom: a teacher at the board and pupils at their desks"}>
          <rect x="64" y="4" width="232" height="34" rx="4" className="d-q-board" />
          <path d="M80 15h58M80 26h92M196 15h64M196 26h40" className="d-q-chalk" />
          <g className="d-q-teacher">
            <circle cx="26" cy="52" r="9" />
            <path d="M10 124c0-30 6-52 16-52s16 22 16 52Z" />
            <path d="M36 80L52 44" className="d-q-pointer" />
          </g>
          {Array.from({ length: pupils }, (_, i) => {
            const c = i % 5, r = Math.floor(i / 5);
            const x = 96 + c * 48, y = 64 + r * 28;
            return (
              <g key={i} className="d-q-pupil" style={{ ["--d" as string]: `${i * 45}ms` }}>
                <circle cx={x} cy={y} r="4.6" />
                <path d={`M${x - 8} ${y + 14}Q${x - 8} ${y + 6.5} ${x} ${y + 6.5}Q${x + 8} ${y + 6.5} ${x + 8} ${y + 14}Z`} />
                <rect x={x - 12} y={y + 12} width="24" height="4" rx="1.5" className="d-q-desk" />
              </g>
            );
          })}
        </svg>
        <p className="d-q-line">{ratioKnown ? `One teacher for every ${pupils} pupils.` : "The ratio is to come from the school."}</p>
        {ratioKnown && (
          <div className="d-q-cap" aria-hidden>
            <span>{Array.from({ length: 30 }, (_, i) => <i key={i} className={i < pupils ? "is-on" : ""} />)}</span>
            <small>{pupils} pupils for each teacher</small>
          </div>
        )}
      </article>

      <article className="d-k d-k--teachers">
        <h3>Teachers <ToConfirm status="placeholder" className="d-tag" /></h3>
        <p className="d-k__big">—</p>
        <ul className="d-q-roles">
          {ROLES.map((r, i) => (
            <li key={r.k} style={{ ["--d" as string]: `${i * 140}ms`, ["--w" as string]: "0%" }}>
              <svg viewBox="0 0 24 24" aria-hidden>{r.g}</svg>
              <div>
                <b>— <em>{r.k}</em></b>
                <span>{r.who} · {r.cls}</span>
                <i />
              </div>
            </li>
          ))}
        </ul>
      </article>

      <article className="d-k d-k--rooms">
        <h3>Classrooms</h3>
        <p className="d-k__big"><CountUp to={stats.classrooms.value} /></p>
        <div className="d-q-plan" aria-hidden>
          {[0, 1].map((blk) => (
            <div key={blk} className="d-q-wing" style={{ ["--cols" as string]: Math.ceil(perWing / 2) }}>
              {Array.from({ length: Math.min(perWing, stats.classrooms.value - blk * perWing) }, (_, i) => <i key={i} style={{ ["--d" as string]: `${(blk * perWing + i) * 20}ms` }} />)}
            </div>
          ))}
        </div>
        <p className="d-q-line">{stats.classrooms.value} classrooms in a {stats.building.value.toLocaleString("en-IN")} sq ft building.</p>
      </article>

      <article className="d-k d-k--labs">
        <h3>Labs</h3>
        <ul className="d-q-labs">
          {LABS.map((l, i) => (
            <li key={l.n} style={{ ["--d" as string]: `${i * 90}ms` }}>
              <svg viewBox="0 0 24 24" aria-hidden>{l.g}</svg>
              <span>{l.n}</span>
            </li>
          ))}
          <li className="d-q-labs__sum"><b><CountUp to={stats.labs.value} /></b><span>labs for hands-on learning, plus an activity room</span></li>
        </ul>
      </article>

      <article className="d-k d-k--area">
        <h3>Campus</h3>
        <p className="d-k__big"><CountUp to={stats.campus.value} /> <small>{stats.campus.unit}</small></p>
        <svg viewBox="0 -8 120 88" className="d-k-area" role="img" aria-label={`The ${stats.campus.value}-acre campus drawn to scale around a football pitch of 7,140 square metres`}>
          <rect x="6" y="6" width="108" height="68" rx="3" className="d-k-area__campus" />
          <rect x={6 + (108 - 108 * sc) / 2} y={6 + (68 - 68 * sc) / 2} width={108 * sc} height={68 * sc} rx="2" className="d-k-area__pitch d-k-area__pitch--in" />
          <text x="60" y="42" textAnchor="middle" className="d-q-tx d-q-tx--in">Football pitch</text>
          <text x="6" y="1" className="d-q-tx">Campus · {stats.campus.value} acres ≈ {(Math.round(campusM2 / 100) * 100).toLocaleString("en-IN")} m²</text>
        </svg>
        <p className="d-q-line">About {(campusM2 / pitch).toFixed(1)} football pitches. Drawn to scale; not the real outline.</p>
      </article>

      <article className="d-k d-k--years">
        <h3>{stats.years.value} years <small>{school.founded.month} {school.founded.year} to today</small></h3>
        <ol className="d-q-time">
          {miles.map((h, i) => (
            <li key={h.year} style={{ ["--d" as string]: `${i * 140}ms` }}>
              <i />
              <b>{h.year}</b>
              <strong>{h.title}</strong>
              <span>{h.body} {h.status !== "real" && <ToConfirm status={h.status} className="d-tag" />}</span>
            </li>
          ))}
        </ol>
      </article>
    </div>
  );
}
