"use client";

import SlotImage from "@/components/r2/SlotImage";
import { useId, useMemo, useState } from "react";
import { AGE_RULE, admissionFacts, classForDob, steps } from "@/content/r2/admissions";
import { phoneDisplay, telHref } from "@/content/r2/contact";
import EnquiryForm, { type EnquiryPrefill } from "./EnquiryForm";
import Tag from "./Tag";
import { Arrow, Phone } from "./icons";
import { radioKeys, useWidth } from "./hooks";
import "./r2.css";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const daysIn = (m: number, y: number) => new Date(y || 2024, m, 0).getDate();

/** Age in whole years and months on a cut-off date given as YYYY-MM-DD. */
function ageOn(dob: string, cutoff: string) {
  const [by, bm, bd] = dob.split("-").map(Number);
  const [cy, cm, cd] = cutoff.split("-").map(Number);
  let months = (cy - by) * 12 + (cm - bm);
  if (cd < bd) months -= 1;
  return { y: Math.floor(months / 12), m: months % 12 };
}
const fmtAge = (a: { y: number; m: number }) => `${a.y} year${a.y === 1 ? "" : "s"}${a.m ? ` ${a.m} month${a.m === 1 ? "" : "s"}` : ""}`;
const fmtDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

export default function AgeFinder({ compact, onEnquire }: { compact?: boolean; onEnquire?: (prefill: EnquiryPrefill) => void }) {
  const uid = useId();
  const [wref, wid] = useWidth<HTMLElement>();
  const shortM = wid > 0 && wid < 520;
  const sessions = admissionFacts.sessions;
  const [session, setSession] = useState(admissionFacts.session);
  const [d, setD] = useState("");
  const [m, setM] = useState("");
  const [y, setY] = useState("");
  const [open, setOpen] = useState(false);

  const thisYear = new Date().getFullYear();
  const years = useMemo(() => Array.from({ length: 20 }, (_, i) => thisYear - i), [thisYear]);
  const maxDay = m ? daysIn(Number(m), Number(y) || 2024) : 31;

  const ready = d && m && y;
  const iso = ready ? `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` : "";
  const valid = ready && Number(d) <= maxDay && new Date(`${iso}T00:00:00`) <= new Date();
  const res = valid ? classForDob(iso, session) : null;
  const bad = ready && !valid;
  const age = res && res.kind !== "invalid" ? ageOn(iso, res.cutoff) : null;
  const steps3 = steps.slice(0, 3);
  const reset = () => setOpen(false);

  return (
    <section ref={wref} className={`r2 r2-mod r2-age${compact ? " r2-age--compact" : ""}`} data-r2="AgeFinder" aria-labelledby={`${uid}-t`}>
      <div className="r2-age-in">
        <header className="r2-head">
          <p className="r2-eyebrow">Admissions {session}</p>
          <h3 className="r2-h3" id={`${uid}-t`}>Which class is my child in?</h3>
          {!compact && <p className="r2-muted">Tell us the date of birth. We tell you the class, and what to do next.</p>}
        </header>

        {sessions.length > 1 && (
          <div className="r2-seg" role="radiogroup" aria-label="Admission session">
            {sessions.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={s === session} tabIndex={s === session ? 0 : -1} onKeyDown={radioKeys} onClick={() => { setSession(s); reset(); }}>{s}</button>
            ))}
          </div>
        )}

        <fieldset className="r2-age-dob">
          <legend>Date of birth</legend>
          <div className="r2-age-selects">
            <label>
              <span className="r2-sr">Day</span>
              <select value={d} onChange={(e) => { setD(e.target.value); reset(); }} aria-invalid={bad || undefined}>
                <option value="">Day</option>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => <option key={n} value={n} disabled={n > maxDay}>{n}</option>)}
              </select>
            </label>
            <label>
              <span className="r2-sr">Month</span>
              <select value={m} onChange={(e) => { setM(e.target.value); reset(); }} aria-invalid={bad || undefined}>
                <option value="">Month</option>
                {MONTHS.map((n, i) => <option key={n} value={i + 1}>{shortM ? n.slice(0, 3) : n}</option>)}
              </select>
            </label>
            <label>
              <span className="r2-sr">Year</span>
              <select value={y} onChange={(e) => { setY(e.target.value); reset(); }} aria-invalid={bad || undefined}>
                <option value="">Year</option>
                {years.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </div>
          {bad && <p className="r2-error" role="alert">That date does not look right. Please check the day and month.</p>}
        </fieldset>

        <div className="r2-age-out" aria-live="polite">
          {!res && !bad && (
            <div className="r2-age-empty">
              <span aria-hidden className="r2-age-ghost" data-img-slot="r2-age-empty" data-generated="true"><SlotImage slot="r2-age-empty" width={56} height={56} sizes="56px" loading="lazy" /></span>
              <p className="r2-muted">Pick day, month and year. The answer appears here.</p>
            </div>
          )}

          {res?.kind === "class" && (
            <article className="r2-age-card" key={`${iso}-${session}`}>
              <p className="r2-eyebrow">For {session}</p>
              <p className="r2-age-class"><span>{res.cls}</span></p>
              <p className="r2-age-line">
                {age && <>Your child is <b>{fmtAge(age)}</b> old on {fmtDate(res.cutoff)}.</>}
              </p>
              {res.note && <p className="r2-muted r2-age-note">{res.note}</p>}
              {!compact && (
                <>
                <p className="r2-eyebrow r2-age-nexth">What comes next</p>
                <ol className="r2-age-next">
                  {steps3.map((s, i) => (
                    <li key={s.id} style={{ ["--i" as string]: i }}><b>{s.title}</b><span className="r2-muted">{s.body}</span></li>
                  ))}
                </ol>
                </>
              )}
              <div className="r2-actions">
                <button type="button" className="r2-btn" aria-expanded={onEnquire ? undefined : open} onClick={() => (onEnquire ? onEnquire({ childClass: res.cls, dob: iso }) : setOpen((o) => !o))}>
                  {open ? "Hide the form" : "Start enquiry"} <Arrow size={18} />
                </button>
              </div>
            </article>
          )}

          {res?.kind === "too-young" && (
            <article className="r2-age-card r2-age-card--soft" key={`${iso}-${session}`}>
              <p className="r2-age-class r2-age-class--sm"><span>Not quite yet</span></p>
              <p className="r2-age-line">{age && <>Your child is <b>{fmtAge(age)}</b> old on {fmtDate(res.cutoff)}, a little under the age for Playgroup.</>}</p>
              <p>Playgroup is the next step, from <b>{res.eligibleFrom}</b>. We would love to meet you then. Pick the next session above to check.</p>
              <div className="r2-actions"><a className="r2-btn r2-btn--ghost" href={telHref}><Phone size={18} /> Talk to us</a></div>
            </article>
          )}

          {res?.kind === "invalid" && (
            <article className="r2-age-card r2-age-card--soft" key={`${iso}-${session}`}>
              <p className="r2-age-class r2-age-class--sm"><span>Not quite yet</span></p>
              <p>Your child is too young for the {session} session. Try the next session above, or call the office.</p>
              <div className="r2-actions"><a className="r2-btn r2-btn--ghost" href={telHref}><Phone size={18} /> Talk to us</a></div>
            </article>
          )}

          {res?.kind === "older" && (
            <article className="r2-age-card r2-age-card--soft" key={`${iso}-${session}`}>
              <p className="r2-age-class r2-age-class--sm"><span>Let&apos;s talk</span></p>
              <p>{res.note} For students beyond Class XII age, the office can guide you on the best route.</p>
              <div className="r2-actions"><a className="r2-btn" href={telHref}><Phone size={18} /> Call {phoneDisplay}</a></div>
            </article>
          )}
        </div>

        {res?.kind === "class" && open && !onEnquire && (
          <div className="r2-reveal" id={`${uid}-form`}>
            <EnquiryForm kind="admission" layout="inline" compact={compact} prefill={{ childClass: res.cls }} autoFocus />
          </div>
        )}

        <p className="r2-rule r2-muted">{AGE_RULE.text} <Tag status={AGE_RULE.status} /></p>
      </div>
    </section>
  );
}
