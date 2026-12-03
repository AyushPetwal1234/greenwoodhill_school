import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BATCHES, cityById } from "@/content/alumni";
import Avatar from "@/components/alumni/Avatar";
import Icon from "@/components/alumni/icons";
import Countdown from "@/components/alumni/portal/Countdown";
import { PageHead, PersonCard } from "@/components/alumni/portal/ui";
import { requireUser } from "@/lib/alumni/auth";
import { getData } from "@/lib/alumni/store";
import { fmtDate, spanStyle, yy } from "@/lib/alumni/util";

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }): Promise<Metadata> {
  const { year } = await params;
  return { title: `Class of ${year}` };
}

export default async function BatchPage({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  const batch = Number(year);
  if (!BATCHES.includes(batch)) notFound();
  const [user, { alumni, events, now }] = await Promise.all([requireUser(), getData()]);
  const all = alumni.filter((a) => a.batch === batch);
  const reps = all.filter((a) => a.rep);
  const mates = all.filter((a) => a.privacy.listed || a.id === user.id);
  const upcoming = events.filter((e) => !e.past);
  const reunion = upcoming.find((e) => e.batches?.includes(batch)) ?? upcoming.find((e) => e.kind === "Reunion");
  const own = reunion?.batches?.includes(batch);
  const anniversary = reunion ? new Date(reunion.date).getFullYear() - batch : 0;
  const cities = [...new Set(all.filter((a) => a.privacy.showCity).map((a) => cityById(a.city)?.name ?? a.city))];
  const industries = [...new Set(all.map((a) => a.industry))];
  const idx = BATCHES.indexOf(batch);

  return (
    <div className="al-page">
      <PageHead
        numeral={yy(batch)}
        eyebrow={batch === user.batch ? "Your batch" : "Batch page"}
        title={
          <>
            Class of <em>{batch}</em>
          </>
        }
        lede={`${all.length} alumni on the portal · ${cities.length} cities · ${industries.length} industries`}
      >
        <nav className="al-batchnav" aria-label="Other batches">
          {idx > 0 && (
            <Link href={`/alumni/portal/batch/${BATCHES[idx - 1]}`} className="al-btn al-btn--ghost al-btn--sm">
              <Icon name="arrow" size={15} style={{ transform: "rotate(180deg)" }} /> {BATCHES[idx - 1]}
            </Link>
          )}
          <Link href="/alumni/portal/batch" className="al-btn al-btn--ghost al-btn--sm">
            All batches
          </Link>
          {idx < BATCHES.length - 1 && (
            <Link href={`/alumni/portal/batch/${BATCHES[idx + 1]}`} className="al-btn al-btn--ghost al-btn--sm">
              {BATCHES[idx + 1]} <Icon name="arrow" size={15} />
            </Link>
          )}
        </nav>
      </PageHead>

      <div className="al-batchtop">
        <figure className="al-classphoto">
          <div className="al-classphoto__frame" aria-hidden>
            <span className="al-classphoto__yy">{yy(batch)}</span>
            <span className="al-classphoto__rows">
              {Array.from({ length: 4 }, (_, r) => (
                <span key={r} style={{ ["--n" as string]: 9 + r }}>
                  {Array.from({ length: 9 + r }, (_, k) => (
                    <i key={k} />
                  ))}
                </span>
              ))}
            </span>
          </div>
          <figcaption>
            <b>Class photo, {batch}</b>
            <span className="al-dim">To come from the school archive. Placeholder until the school scans its batch photographs.</span>
          </figcaption>
        </figure>

        {reunion && (
          <section className="al-panel al-glass al-reunion" aria-labelledby="al-reunion-title">
            <p className="al-eyebrow">{own ? `${anniversary}-year reunion` : "Next reunion"}</p>
            <h2 id="al-reunion-title" className="al-h3">
              {reunion.title}
            </h2>
            <p className="al-mono al-dim">
              {fmtDate(reunion.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {reunion.venue}
            </p>
            <Countdown to={reunion.date} serverNow={now} />
            <Link href="/alumni/portal/events" className="al-btn al-btn--gold al-btn--sm">
              RSVP <Icon name="arrow" size={15} />
            </Link>
          </section>
        )}
      </div>

      <section className="al-psec" aria-labelledby="al-reps-title">
        <h2 id="al-reps-title" className="al-h2s">
          Batch reps
        </h2>
        <p className="al-dim">Reps keep the batch in touch and help the school plan reunions.</p>
        <ul className="al-reps">
          {reps.map((a) => (
            <li key={a.id}>
              <Link href={`/alumni/portal/people/${a.id}`} className="al-glass">
                <Avatar id={a.id} name={a.name} size={46} ring />
                <span>
                  <b>{a.name}</b>
                  <small className="al-dim">{a.title}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="al-psec" aria-labelledby="al-classmates-title">
        <div className="al-panel__head">
          <h2 id="al-classmates-title" className="al-h2s">
            Classmates <span className="al-dim">· {mates.length}</span>
          </h2>
          <Link href={`/alumni/portal/directory?batch=${batch}`} className="al-link">
            Open in directory <Icon name="arrow" size={14} />
          </Link>
        </div>
        <div className="al-gridwrap">
          <div className="al-grid">
            {mates.map((a, i) => (
              <PersonCard key={a.id} a={a} viewerId={user.id} style={spanStyle(i, mates.length, [1, 2, 3, 3])} />
            ))}
          </div>
        </div>
        {all.length > mates.length && (
          <p className="al-note">
            <Icon name="lock" size={14} /> {all.length - mates.length} classmate{all.length - mates.length === 1 ? " has" : "s have"} chosen not to be listed.
          </p>
        )}
      </section>
    </div>
  );
}
