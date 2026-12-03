import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { DISTINGUISHED, STORIES } from "@/content/alumni";
import Avatar from "@/components/alumni/Avatar";
import Icon from "@/components/alumni/icons";
import { contactFor, JobCard } from "@/components/alumni/portal/ui";
import { requireUser } from "@/lib/alumni/auth";
import { getData } from "@/lib/alumni/store";
import { spanStyle, yy } from "@/lib/alumni/util";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { alumni } = await getData();
  return { title: alumni.find((a) => a.id === id)?.name ?? "Profile" };
}

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, { alumni, jobs }] = await Promise.all([requireUser(), getData()]);
  const a = alumni.find((x) => x.id === id);
  // Unlisted members are only visible to themselves (batch reps stay reachable for their batch).
  if (!a || (!a.privacy.listed && a.id !== user.id && !a.rep)) notFound();
  const self = a.id === user.id;
  const c = contactFor(a, user.id);
  const dist = DISTINGUISHED.find((d) => d.id === a.id);
  const stories = STORIES.filter((s) => s.alumnusId === a.id);
  const posted = jobs.filter((j) => j.postedBy === a.id);
  const mates = alumni.filter((x) => x.batch === a.batch && x.id !== a.id && x.privacy.listed).slice(0, 6);

  return (
    <div className="al-page">
      <nav className="al-crumbs" aria-label="Breadcrumb">
        <Link href="/alumni/portal/directory">
          <Icon name="arrow" size={16} style={{ transform: "rotate(180deg)" }} /> Directory
        </Link>
      </nav>
      <section className="al-profile al-glass">
        <span className="al-profile__num" aria-hidden>
          {yy(a.batch)}
        </span>
        <Avatar id={a.id} name={a.name} size={112} ring />
        <div className="al-profile__id">
          <p className="al-eyebrow">
            Class of {a.batch} · {a.stream}
            {a.rep ? " · Batch rep" : ""}
          </p>
          <h1 className="al-ptitle">{a.name}</h1>
          <p className="al-profile__role">
            {a.title}
            {a.organisation && <span className="al-dim"> · {a.organisation}</span>}
          </p>
          <ul className="al-profile__tags">
            <li className="al-tag">{a.industry}</li>
            {a.mentor && <li className="al-tag al-tag--gold">Open to mentoring</li>}
            {dist && <li className="al-tag al-tag--orange">Distinguished alumni</li>}
          </ul>
        </div>
        {self && (
          <Link href="/alumni/portal/me" className="al-btn al-btn--gold al-btn--sm al-profile__edit">
            Edit profile
          </Link>
        )}
      </section>

      <div className="al-dash al-dash--2">
        <section className="al-panel al-glass" aria-labelledby="al-about">
          <h2 id="al-about" className="al-h3">
            About
          </h2>
          <p>{a.bio || <span className="al-dim">No bio yet.</span>}</p>
          {dist && (
            <>
              <p className="al-dist__desig">{dist.designation}</p>
              <ul className="al-dist__list">
                {dist.achievements.map((x) => (
                  <li key={x}>
                    <Icon name="star" size={14} /> {x}
                  </li>
                ))}
              </ul>
            </>
          )}
          {a.mentor && a.mentorTopics.length > 0 && (
            <p className="al-dim">
              Mentors on: <span className="al-ink">{a.mentorTopics.join(" · ")}</span>
            </p>
          )}
        </section>
        <section className="al-panel al-glass" aria-labelledby="al-contact">
          <h2 id="al-contact" className="al-h3">
            Contact
          </h2>
          <ul className="al-contact">
            <li>
              <Icon name="pin" size={18} /> {c.city ?? <span className="al-dim">Location private</span>}
            </li>
            <li>
              <Icon name="mail" size={18} /> {c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : <span className="al-dim">Email private</span>}
            </li>
            <li>
              <Icon name="phone" size={18} /> {c.phone ? <a href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a> : <span className="al-dim">Phone private</span>}
            </li>
            {a.linkedin && (self || a.privacy.showEmail) && (
              <li>
                <Icon name="link" size={18} />{" "}
                <a href={a.linkedin} target="_blank" rel="noreferrer">
                  LinkedIn
                </a>
              </li>
            )}
          </ul>
          {self && <p className="al-note">You always see your own details. Others see only what your privacy settings allow.</p>}
        </section>
      </div>

      {stories.length > 0 && (
        <section className="al-psec" aria-labelledby="al-pstories">
          <h2 id="al-pstories" className="al-h2s">
            Stories
          </h2>
          <ul className="al-mini">
            {stories.map((s) => (
              <li key={s.slug}>
                <Link href={`/alumni/stories/${s.slug}`} className="al-link">
                  {s.title} <Icon name="arrow" size={14} />
                </Link>
                <span className="al-mono al-dim">{s.kind}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {posted.length > 0 && (
        <section className="al-psec" aria-labelledby="al-pjobs">
          <h2 id="al-pjobs" className="al-h2s">
            Opportunities posted
          </h2>
          <div className="al-gridwrap">
            <div className="al-grid">
              {posted.map((j, i) => (
                <JobCard key={j.id} j={j} style={spanStyle(i, posted.length, [1, 2, 3, 3])} />
              ))}
            </div>
          </div>
        </section>
      )}

      {mates.length > 0 && (
        <section className="al-psec" aria-labelledby="al-pmates">
          <div className="al-panel__head">
            <h2 id="al-pmates" className="al-h2s">
              Also from {a.batch}
            </h2>
            <Link href={`/alumni/portal/batch/${a.batch}`} className="al-link">
              Batch page <Icon name="arrow" size={14} />
            </Link>
          </div>
          <ul className="al-mates al-mates--row">
            {mates.map((m) => (
              <li key={m.id}>
                <Link href={`/alumni/portal/people/${m.id}`}>
                  <Avatar id={m.id} name={m.name} size={40} ring={m.rep} />
                  <span>
                    <b>{m.name}</b>
                    <small className="al-dim">{m.title}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
