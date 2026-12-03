"use client";

import SlotImage from "@/components/r2/SlotImage";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { facilities, fixtures, sports, sportsDay, sportsTrials } from "@/content/r2/sports";
import { img } from "@/content/media";
import EnquiryForm from "./EnquiryForm";
import Tag from "./Tag";
import { Arrow, Clock, Pin, SPORT_ICONS, Shield, Star } from "./icons";
import { useReducedMotion } from "./hooks";
import "./r2.css";

const safeImg = (k: string) => {
  try {
    return img(k);
  } catch {
    return null;
  }
};
const fmtDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return { day: d.getDate(), mon: d.toLocaleString("en-IN", { month: "short" }) };
};

function SportIcon({ id, size = 22 }: { id: string; size?: number }) {
  const I = SPORT_ICONS[id] ?? SPORT_ICONS.cricket;
  return <>{I({ size })}</>;
}

export default function SportsHub({ compact, seeAllHref, linkSlot }: { compact?: boolean; seeAllHref?: string; linkSlot?: ReactNode }) {
  const uid = useId();
  const reduced = useReducedMotion();
  const [id, setId] = useState(sports[0].id);
  const [shotAt, setShotAt] = useState({ id: sports[0].id, n: 0 });
  const [trialFor, setTrialFor] = useState<string | null>(null);
  const s = sports.find((x) => x.id === id) ?? sports[0];
  const photos = s.media.map(safeImg).filter(Boolean) as NonNullable<ReturnType<typeof safeImg>>[];
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const shot = shotAt.id === id ? shotAt.n : 0;
  const setShot = (f: number | ((n: number) => number)) => setShotAt((c) => ({ id, n: typeof f === "function" ? f(c.id === id ? c.n : 0) : f }));
  const trial = trialFor === id;
  const setTrial = (f: boolean | ((t: boolean) => boolean)) => setTrialFor((c) => ((typeof f === "function" ? f(c === id) : f) ? id : null));
  useEffect(() => {
    if (reduced || photos.length < 2 || compact) return;
    const t = window.setInterval(() => setShotAt((c) => ({ id, n: ((c.id === id ? c.n : 0) + 1) % photos.length })), 4800);
    return () => window.clearInterval(t);
  }, [id, reduced, photos.length, compact]);

  const onKey = (e: KeyboardEvent, i: number) => {
    const n = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : null;
    if (n === null) return;
    e.preventDefault();
    const j = (n + sports.length) % sports.length;
    setId(sports[j].id);
    tabs.current[j]?.focus();
  };

  /* ---------- compact: swipeable cards ---------- */
  if (compact)
    return (
      <section className="r2 r2-mod r2-sp r2-sp--compact" data-r2="SportsHub" aria-label="Sports at Greenwood Hills School">
        <div className="r2-sp-in">
          <header className="r2-head">
            <p className="r2-eyebrow">Sports</p>
            <h3 className="r2-h3">Find your game</h3>
          </header>
          <ul className="r2-sp-rail" aria-label="Sports, swipe for more">
            {sports.map((x) => {
              const p = safeImg(x.media[0] ?? "");
              return (
                <li key={x.id} className="r2-sp-card">
                  {p ? <Image src={p.src} alt="" width={640} height={420} sizes="260px" className="r2-sp-card-img" /> : <div className="r2-sp-card-img r2-sp-card-img--plain" data-img-slot="r2-sport-card-plain" data-generated="true"><SlotImage slot="r2-sport-card-plain" fill sizes="(max-width: 767px) 220px, 240px" loading="lazy" className="slot-art" /></div>}
                  <div className="r2-sp-card-shade" />
                  <div className="r2-sp-card-body">
                    <span className="r2-sp-ico"><SportIcon id={x.id} /></span>
                    <b>{x.name}</b>
                    <span className="r2-sp-card-meta">{x.training.days === "To come" ? "Days to come" : `${x.training.days} · ${x.training.time}`}</span>
                  </div>
                </li>
              );
            })}
          </ul>
          {(seeAllHref || linkSlot) && (
            <div className="r2-rf-cta r2-rf-cta--compact">
              {linkSlot}
              {seeAllHref && <Link className="r2-link" href={seeAllHref}>All sports and trials <Arrow size={16} /></Link>}
            </div>
          )}
        </div>
      </section>
    );

  const photo = photos[shot % Math.max(1, photos.length)];
  const upcoming = fixtures.filter((f) => f.sport === id);
  const strip = upcoming.length ? upcoming : fixtures;

  return (
    <section className="r2 r2-mod r2-sp" data-r2="SportsHub" aria-labelledby={`${uid}-t`}>
      <div className="r2-sp-in">
        <header className="r2-head">
          <p className="r2-eyebrow">Sports</p>
          <h3 className="r2-h3" id={`${uid}-t`}>Find your game</h3>
          <p className="r2-muted">Pick a sport to see where and when the team trains. Then book a trial.</p>
        </header>

        <div className="r2-sp-tabs" role="tablist" aria-label="Sports">
          {sports.map((x, i) => (
            <button
              key={x.id}
              ref={(el) => { tabs.current[i] = el; }}
              type="button"
              role="tab"
              id={`${uid}-tab-${x.id}`}
              aria-selected={x.id === id}
              aria-controls={`${uid}-panel`}
              tabIndex={x.id === id ? 0 : -1}
              className="r2-sp-tab"
              onClick={() => setId(x.id)}
              onKeyDown={(e) => onKey(e, i)}
            >
              <SportIcon id={x.id} size={20} />
              <span>{x.name}</span>
            </button>
          ))}
        </div>

        <div className="r2-sp-panel" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${id}`}>
          <figure className="r2-sp-photo" key={`${id}-${shot}`} data-plain={photo ? undefined : ""}>
            {photo ? (
              <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes="(min-width: 900px) 55vw, 100vw" className="r2-sp-img" priority={false} />
            ) : (
              <div className="r2-sp-noimg" data-img-slot="r2-sport-nophoto" data-generated="true">
                <SlotImage slot="r2-sport-nophoto" fill sizes="(max-width: 899px) 92vw, 640px" loading="lazy" className="slot-art" />
                <span><SportIcon id={id} size={72} /></span>
                <p>Photo to come from the school</p>
              </div>
            )}
            <figcaption className="r2-sp-cap">
              <span className="r2-sp-ico"><SportIcon id={id} size={20} /></span>
              <b>{s.name}</b>
              <Tag status={s.status} label="Not confirmed" />
            </figcaption>
            {photos.length > 1 && (
              <div className="r2-sp-dots" role="group" aria-label="Photos">
                {photos.map((_, i) => <button key={i} type="button" aria-label={`Photo ${i + 1}`} aria-current={i === shot % photos.length} onClick={() => setShot(i)} />)}
              </div>
            )}
          </figure>

          <div className="r2-sp-info" key={id}>
            <p className="r2-sp-blurb">{s.blurb}</p>
            <dl className="r2-facts">
              <div><dt><Clock size={16} /> Training</dt><dd>{s.training.days}{s.training.time !== "To come" && `, ${s.training.time}`} <Tag status={s.training.status} /></dd></div>
              <div><dt><Pin size={16} /> Venue</dt><dd>{s.training.venue} <Tag status={s.training.status} /></dd></div>
              <div><dt><Shield size={16} /> Coach</dt><dd>{s.coach.name} <Tag status={s.coach.status} /></dd></div>
            </dl>
            <div className="r2-actions">
              <button type="button" className="r2-btn" aria-expanded={trial} onClick={() => setTrial((t) => !t)}>
                {trial ? "Hide the form" : `Book a trial in ${s.name}`} <Arrow size={18} />
              </button>
            </div>
            <p className="r2-muted r2-sp-trials">{sportsTrials.text} <Tag status={sportsTrials.status} /></p>
          </div>
        </div>

        {trial && (
          <div className="r2-reveal">
            <EnquiryForm kind="sports" prefill={{ sport: s.name }} autoFocus />
          </div>
        )}

        <div className="r2-sp-block">
          <h4 className="r2-h4">Facilities</h4>
          <ul className="r2-sp-fac">
            {facilities.map((f) => (
              <li key={f.id}>
                <b>{f.name}</b>
                <span className="r2-muted">{f.fact}</span>
                <Tag status={f.status} />
              </li>
            ))}
          </ul>
        </div>

        <div className="r2-sp-block">
          <h4 className="r2-h4">{upcoming.length ? `${s.name} fixtures` : "Fixtures and results"}</h4>
          <ul className="r2-strip" aria-label="Fixtures and results">
            {strip.map((f) => {
              const dt = fmtDay(f.date);
              return (
                <li key={f.id} className="r2-strip-card">
                  <span className="r2-date"><b>{dt.day}</b>{dt.mon}</span>
                  <span><b>{f.title}</b><span className="r2-muted">{f.venue}</span></span>
                  <Tag status={f.status} label="Sample date" />
                </li>
              );
            })}
            <li className="r2-strip-card r2-strip-card--done">
              <span className="r2-date"><Star size={22} /></span>
              <span><b>{sportsDay.title}</b><span className="r2-muted">{sportsDay.note}</span></span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
