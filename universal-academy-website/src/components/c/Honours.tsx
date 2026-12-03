"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import { gsap, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { achievements, results, type Achievement, type Status } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { Icon, Label, Photo, hasPhoto } from "./ui";

/** Filter tabs: "All" plus every category that has at least one item. */
const CATS = ["All", ...Array.from(new Set(achievements.map((a) => a.category as string)))];

/** One results row as the board draws it. Greenwood publishes no year-by-year ICSE / ISC results yet,
    so rows may be placeholders (no counts, a dash for the percentage). */
type Row = { cls: string; year: string; registered?: number | string; passed?: number | string; pct?: number | string; status?: Status };
const ROWS = results.rows as readonly Row[];

/** Achievements & Excellence: photo cards by category. */
export function Achievements() {
  const root = useRef<HTMLElement>(null);
  const [cat, setCat] = useState<string>("All");
  const list = achievements.filter((a) => cat === "All" || a.category === cat);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(gsap.utils.toArray(".c-ach__head > *", root.current), {
        y: 30,
        autoAlpha: 0,
        stagger: 0.08,
        duration: 1.2,
        ease: "expo.out",
        scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
      });
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        gsap.utils.toArray(".c-ach__card", root.current),
        { autoAlpha: 0, y: 40 },
        { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out", scrollTrigger: { trigger: ".c-ach__grid", start: "top 85%", once: true } },
      );
    },
    { scope: root, dependencies: [cat] },
  );

  return (
    <section ref={root} id="achievements" className="c-ach c-tone--green" aria-label="Achievements and excellence">
      <div className="c-ach__head">
        <Label hi="उपलब्धियाँ" en="Achievements & Excellence" />
        <h2 className="c-h2">
          Honours, <em>earned</em>
        </h2>
        <div className="c-tabs" role="tablist" aria-label="Filter by category">
          {CATS.map((c) => (
            <button key={c} role="tab" type="button" aria-selected={cat === c} className={clsx("c-tab", cat === c && "is-on")} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
      <div className="c-ach__grid">
        {list.map((a, i) => (
          <AchCard key={a.title} a={a} wide={cat === "All" && (i === 0 || i === 3 || i === 5)} />
        ))}
      </div>
    </section>
  );
}

function AchCard({ a, wide }: { a: Achievement; wide: boolean }) {
  return (
    <article className={clsx("c-ach__card", wide && "is-wide", !a.image && "is-text")}>
      <div className="c-ach__photo" data-reveal>
        {hasPhoto(a.image) ? (
          <Photo k={a.image} sizes="(min-width:1024px) 40vw, 100vw" style={a.image === "award-ranking" ? { objectFit: "contain", background: "#0b0b0d" } : undefined} />
        ) : (
          <div className="c-ach__plate" aria-hidden>
            <span>{a.year}</span>
          </div>
        )}
        <Placeholder status={a.status} className="c-ach__badge" />
      </div>
      <div className="c-ach__text">
        <p className="c-ach__meta">
          <span>{a.category}</span>
          <span>{a.year}</span>
        </p>
        <h3 className="c-ach__title">{a.title}</h3>
        <p className="c-ach__body">{a.body}</p>
      </div>
    </article>
  );
}

/** Honours board: results rows and honours write in gold, one line at a time, while pinned. */
export function Results() {
  const root = useRef<HTMLElement>(null);
  const xRows = ROWS.filter((r) => r.cls === "X");
  const xiiRows = ROWS.filter((r) => r.cls === "XII");
  /** From the school's own gallery captions; years and details still to confirm with the school. */
  const honours: { year: string; text: string; status: Status }[] = [
    { year: "2026", text: "Times Achievers awards · students honoured", status: "to-confirm" },
    { year: "—", text: "DDPSA Inter-School Cricket · hosted at Greenwood", status: "to-confirm" },
    { year: "—", text: "Fencing Association of Uttarakhand event", status: "to-confirm" },
  ];

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const lines = gsap.utils.toArray<HTMLElement>(".c-board__line", root.current);
      const splits = lines.map((l) => SplitText.create(l.querySelectorAll(".c-board__write, .c-board__num"), { type: "words,chars", charsClass: "c-ch" }));
      const mm = gsap.matchMedia();
      mm.add(
        { desk: "(min-width: 1024px)", mob: "(max-width: 1023px)" },
        (ctx) => {
          const desk = ctx.conditions?.desk;
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: desk
              ? { trigger: root.current!.querySelector(".c-board-wrap"), start: "top top", end: () => `+=${window.innerHeight * 1.8}`, pin: true, anticipatePin: 1, scrub: 0.6 }
              : { trigger: root.current!.querySelector(".c-board"), start: "top 75%", end: "bottom 40%", scrub: 0.6 },
          });
          tl.from(root.current!.querySelectorAll(".c-board__frame i"), { scaleX: 0, scaleY: 0, duration: 0.6, stagger: 0.05 }, 0);
          lines.forEach((l, i) => {
            const chars = splits[i].chars;
            tl.fromTo(chars, { opacity: 0.08, color: "rgba(226,194,127,.4)" }, { opacity: 1, color: "#E2C27F", stagger: 0.012, duration: 0.2 }, 0.3 + i * 0.35);
            tl.from(l.querySelector(".c-board__dots"), { scaleX: 0, transformOrigin: "0 50%", duration: 0.3 }, 0.3 + i * 0.35);
            const aux = l.querySelectorAll(".c-board__aux");
            if (aux.length) tl.from(aux, { opacity: 0, duration: 0.2 }, 0.45 + i * 0.35);
          });
        },
      );
      gsap.from(gsap.utils.toArray(".c-glance__fig", root.current), {
        y: 40,
        autoAlpha: 0,
        stagger: 0.08,
        duration: 1.2,
        ease: "expo.out",
        scrollTrigger: { trigger: root.current!.querySelector(".c-glance"), start: "top 85%", once: true },
      });
      return () => splits.forEach((s) => s.revert());
    },
    { scope: root },
  );

  return (
    <section ref={root} id="results" className="c-results c-tone--graphite" aria-label="Results at a glance">
      <div className="c-board-wrap">
        <div className="c-board">
          <div className="c-board__frame" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </div>
          <header className="c-board__head">
            <Label hi="परिणाम" en="Results · Board examinations" />
            <h2 className="c-board__title">Roll of Honour</h2>
            <p className="c-board__src">ICSE · ISC · {results.source}</p>
          </header>
          <div className="c-board__cols">
            <div>
              <h3 className="c-board__cls">Class X · ICSE</h3>
              <ol className="c-board__list">
                {xRows.length ? xRows.map((r, i) => <BoardRow key={`${r.year}-${i}`} r={r} />) : <PendingRow />}
              </ol>
            </div>
            <div>
              <h3 className="c-board__cls">Class XII · ISC</h3>
              <ol className="c-board__list">
                {xiiRows.length ? xiiRows.map((r, i) => <BoardRow key={`${r.year}-${i}`} r={r} />) : <PendingRow />}
              </ol>
            </div>
          </div>
          <div className="c-board__honours">
            <h3 className="c-board__cls">Distinctions</h3>
            <ol className="c-board__list">
              {honours.map((h) => (
                <li key={h.text} className="c-board__line">
                  <span className="c-board__write">{h.text}</span>
                  <span className="c-board__dots" aria-hidden />
                  <span className="c-board__pct c-board__pct--yr">
                    <span className="c-board__num">{h.year}</span>
                    <Placeholder status={h.status} className="c-board__badge" />
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <div className="c-glance">
        {results.glance.map((g, i) => (
          <div key={`${g.label}-${i}`} className="c-glance__fig">
            <span className="c-glance__value">{g.value}</span>
            <span className="c-glance__label">{g.label}</span>
            <span className="c-glance__note">{g.note}</span>
            <Placeholder status={g.status} />
          </div>
        ))}
      </div>

      <div className="c-toppers">
        <div className="c-toppers__head">
          <Label hi="मेधावी" en="Our toppers" />
          <p>Names and photographs to come from the school.</p>
        </div>
        <ul className="c-toppers__list">
          {results.toppers.map((t, i) => (
            <li key={`${t.name}-${i}`} className="c-topper">
              <span className="c-topper__frame" aria-hidden>
                <svg viewBox="0 0 80 100">
                  <path d="M40 18a14 14 0 1 1 0 28a14 14 0 1 1 0-28Zm-26 74c2-18 13-28 26-28s24 10 26 28" fill="none" stroke="currentColor" strokeWidth="1" />
                </svg>
              </span>
              <span className="c-topper__name">{t.name}</span>
              <span className="c-topper__meta">
                Class {t.cls} · {t.year} · Score {t.score}
              </span>
              <Placeholder status={t.status} />
            </li>
          ))}
        </ul>
        <div className="c-toppers__ctas">
          {results.buttons.map((b, i) => (
            <a key={b} href={i === 3 ? "#achievements" : "#results"} className={i === 0 ? "c-btn c-btn--gold" : "c-btn c-btn--line"}>
              {b} {i === 0 && <Icon name="arrow" size={18} />}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function BoardRow({ r }: { r: Row }) {
  const counted = typeof r.passed === "number" && typeof r.registered === "number";
  const pct = typeof r.pct === "number" ? `${r.pct}%` : (r.pct ?? "—");
  return (
    <li className="c-board__line">
      <span className="c-board__write">{r.year}</span>
      <span className="c-board__dots" aria-hidden />
      {counted && (
        <span className="c-board__aux">
          {r.passed} of {r.registered} passed
        </span>
      )}
      <span className="c-board__pct">
        <span className="c-board__num">{pct}</span>
        {r.status && <Placeholder status={r.status} className="c-board__badge" />}
      </span>
    </li>
  );
}

/** Shown in place of results the school has not published yet. */
function PendingRow() {
  return (
    <li className="c-board__line">
      <span className="c-board__write">Results to come</span>
      <span className="c-board__dots" aria-hidden />
      <span className="c-board__pct">
        <span className="c-board__num">—</span>
        <Placeholder status="placeholder" className="c-board__badge" />
      </span>
    </li>
  );
}
