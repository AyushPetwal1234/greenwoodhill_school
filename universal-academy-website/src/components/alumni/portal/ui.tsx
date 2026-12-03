import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Alumnus, Job } from "@/content/alumni";
import type { EventWithSeats } from "@/lib/alumni/store";
import { dayMonth, fmtDate, fmtTime, place, yy } from "@/lib/alumni/util";
import Avatar from "../Avatar";
import Icon from "../icons";
import RsvpButton from "./RsvpButton";

export function PageHead({ eyebrow, title, lede, children, numeral }: { eyebrow: string; title: ReactNode; lede?: ReactNode; children?: ReactNode; numeral?: string }) {
  return (
    <header className="al-phead">
      {numeral && (
        <span className="al-phead__num" aria-hidden>
          {numeral}
        </span>
      )}
      <p className="al-eyebrow">{eyebrow}</p>
      <h1 className="al-ptitle">{title}</h1>
      {lede && <p className="al-lede">{lede}</p>}
      {children && <div className="al-phead__extra">{children}</div>}
    </header>
  );
}

/** Contact details are shown only when the person allowed it (or it's your own card). */
export function contactFor(a: Alumnus, viewerId: string) {
  const self = a.id === viewerId;
  return {
    email: self || a.privacy.showEmail ? a.email : null,
    phone: (self || a.privacy.showPhone) && a.phone ? a.phone : null,
    city: self || a.privacy.showCity ? place(a) : null,
  };
}

export function PersonCard({ a, viewerId, style, compact }: { a: Alumnus; viewerId: string; style?: CSSProperties; compact?: boolean }) {
  const c = contactFor(a, viewerId);
  return (
    <article className="al-person al-glass" style={style}>
      <Link href={`/alumni/portal/people/${a.id}`} className="al-person__link">
        <Avatar id={a.id} name={a.name} size={compact ? 44 : 52} ring={a.rep} />
        <span className="al-person__id">
          <b>{a.name}</b>
          <span className="al-mono al-dim">
            Class of {a.batch}
            {a.rep ? " · Batch rep" : ""}
          </span>
        </span>
        <span className="al-person__yy" aria-hidden>
          {yy(a.batch)}
        </span>
      </Link>
      <p className="al-person__role">
        {a.title}
        {a.organisation ? <span className="al-dim"> · {a.organisation}</span> : null}
      </p>
      {!compact && (
        <ul className="al-person__meta">
          {c.city && (
            <li>
              <Icon name="pin" size={14} /> {c.city}
            </li>
          )}
          <li>
            <span className="al-tag">{a.industry}</span>
            {a.mentor && <span className="al-tag al-tag--gold">Mentor</span>}
          </li>
          {c.email ? (
            <li>
              <Icon name="mail" size={14} /> <a href={`mailto:${c.email}`}>{c.email}</a>
            </li>
          ) : (
            <li className="al-dim">
              <Icon name="lock" size={14} /> Contact details private
            </li>
          )}
          {c.phone && (
            <li>
              <Icon name="phone" size={14} /> <a href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a>
            </li>
          )}
        </ul>
      )}
    </article>
  );
}

export function EventCard({ e, going, style, byId }: { e: EventWithSeats; going: boolean; style?: CSSProperties; byId: Map<string, Alumnus> }) {
  const dm = dayMonth(e.date);
  const faces = e.attendees.map((id) => byId.get(id)).filter(Boolean).slice(0, 5) as Alumnus[];
  return (
    <article className="al-pev al-glass" style={style} id={`ev-${e.id}`}>
      <div className="al-pev__top">
        <div className="al-ev__date">
          <span className="al-ev__day">{dm.day}</span>
          <span className="al-mono">
            {dm.month} · {dm.weekday}
          </span>
        </div>
        <span className="al-tag">{e.kind}</span>
      </div>
      <h3>{e.title}</h3>
      <p className="al-ev__where">
        <Icon name={e.online ? "globe" : "pin"} size={15} /> {e.venue}
      </p>
      <p className="al-mono al-dim">
        {fmtDate(e.date, { weekday: "long", day: "numeric", month: "long" })} · {fmtTime(e.date)}
        {e.end ? ` – ${fmtTime(e.end)}` : ""}
      </p>
      <p className="al-pev__sum">{e.summary}</p>
      {e.batches && <p className="al-pev__batches">Reunion batches: {e.batches.map((b) => `Class of ${b}`).join(" · ")}</p>}
      {faces.length > 0 && (
        <div className="al-faces" aria-label={`Going: ${faces.map((f) => f.name).join(", ")}${e.attendees.length > faces.length ? ` and ${e.attendees.length - faces.length} more` : ""}`}>
          {faces.map((f) => (
            <Avatar key={f.id} id={f.id} name={f.name} size={28} />
          ))}
          <span className="al-mono al-dim">{e.attendees.length} alumni going</span>
        </div>
      )}
      {e.past ? (
        <p className="al-note">This event has happened. Photos follow in the gallery.</p>
      ) : (
        <RsvpButton eventId={e.id} going={going} taken={e.taken} capacity={e.capacity} title={e.title} />
      )}
    </article>
  );
}

export function JobCard({ j, poster, style }: { j: Job; poster?: Alumnus; style?: CSSProperties }) {
  const isUrl = /^https?:/.test(j.apply);
  return (
    <article className="al-job al-glass" style={style} id={`job-${j.id}`}>
      <div className="al-job__top">
        <span className="al-tag" data-type={j.type}>
          {j.type}
        </span>
        {j.remote && <span className="al-tag">Remote-friendly</span>}
        <span className="al-mono al-dim al-job__date">{fmtDate(j.postedAt, { day: "numeric", month: "short" })}</span>
      </div>
      <h3>{j.title}</h3>
      <p className="al-job__co">
        {j.company} · <span className="al-dim">{j.location}</span>
      </p>
      <p className="al-job__desc">{j.description}</p>
      <div className="al-job__foot">
        {poster && (
          <Link href={`/alumni/portal/people/${poster.id}`} className="al-job__by">
            <Avatar id={poster.id} name={poster.name} size={26} />
            <span>
              {poster.name} <span className="al-dim">{yy(poster.batch)}</span>
            </span>
          </Link>
        )}
        {j.deadline && <span className="al-mono al-dim">Apply by {fmtDate(j.deadline, { day: "numeric", month: "short" })}</span>}
      </div>
      <a className="al-btn al-btn--ghost al-btn--sm" href={isUrl ? j.apply : `mailto:${j.apply}?subject=${encodeURIComponent(j.title)}`} {...(isUrl ? { target: "_blank", rel: "noreferrer" } : {})}>
        How to apply <Icon name="arrow" size={15} />
      </a>
    </article>
  );
}
