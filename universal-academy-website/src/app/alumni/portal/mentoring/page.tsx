import Link from "next/link";
import type { Metadata } from "next";
import { MENTOR_REQUESTS } from "@/content/alumni";
import Avatar from "@/components/alumni/Avatar";
import Icon from "@/components/alumni/icons";
import { OfferForm, RequestCard } from "@/components/alumni/portal/Mentoring";
import { PageHead } from "@/components/alumni/portal/ui";
import { requireUser } from "@/lib/alumni/auth";
import { getData } from "@/lib/alumni/store";
import { dayMonth, spanStyle, yy } from "@/lib/alumni/util";
import { getConcept } from "@/lib/concept-server";

export const metadata: Metadata = { title: "Mentoring" };

export default async function MentoringPage() {
  const [user, { alumni, events, mentorOffers, helps }, concept] = await Promise.all([requireUser(), getData(), getConcept()]);
  const mentors = alumni.filter((a) => a.mentor && a.privacy.listed);
  const offer = mentorOffers[user.id];
  const current = user.mentor ? { topics: user.mentorTopics, formats: offer?.formats ?? ["One-to-one mentoring"], capacity: offer?.capacity ?? 2, note: offer?.note ?? "" } : null;
  const sessions = events.filter((e) => !e.past && (e.kind === "Career session" || e.kind === "Webinar" || e.kind === "Guest lecture"));

  return (
    <div className="al-page">
      <PageHead eyebrow="Alumni interaction" title={<>Mentor a <em>student</em></>} lede="Classes XI and XII ask; alumni answer. Mentoring, career sessions and guest lectures, all arranged through the school." />

      <div className="al-mentorlay">
        <OfferForm current={current} />
        <aside className="al-panel al-glass" aria-labelledby="al-sessions">
          <h2 id="al-sessions" className="al-h3">
            Career sessions & lectures
          </h2>
          <ul className="al-mini">
            {sessions.map((e) => {
              const dm = dayMonth(e.date);
              return (
                <li key={e.id} className="al-mini__ev">
                  <span className="al-mini__date">
                    <b>{dm.day}</b> {dm.month}
                  </span>
                  <span>
                    <b>{e.title}</b>
                    <span className="al-mono al-dim">
                      {e.kind} · {e.left} seats left
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          <Link href="/alumni/portal/events" className="al-link">
            RSVP on the events page <Icon name="arrow" size={14} />
          </Link>
          <p className="al-note">Want to give a guest lecture? Tick “Guest lecture” in your offer and the subject teacher will get in touch.</p>
        </aside>
      </div>

      <section className="al-psec" aria-labelledby="al-reqs">
        <h2 id="al-reqs" className="al-h2s">
          Student requests <span className="al-dim">· {MENTOR_REQUESTS.length} open</span>
        </h2>
        <p className="al-dim">
          Shown without names: students are minors, so the school introduces you. Students ask from the “Alumni mentors” link in their student portal
          {concept ? (
            <>
              {" "}
              (<Link href={`/${concept}/student`} className="al-link">see the student side</Link>)
            </>
          ) : null}
          .
        </p>
        <div className="al-gridwrap">
          <div className="al-grid">
            {MENTOR_REQUESTS.map((r, i) => (
              <div key={r.id} style={spanStyle(i, MENTOR_REQUESTS.length, [1, 2, 3, 3])}>
                <RequestCard r={r} helping={(helps[r.id] ?? []).includes(user.id)} count={(helps[r.id] ?? []).length} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="al-psec" aria-labelledby="al-mentors">
        <h2 id="al-mentors" className="al-h2s">
          Mentors <span className="al-dim">· {mentors.length}</span>
        </h2>
        <ul className="al-mates al-mates--row">
          {mentors.map((m) => (
            <li key={m.id}>
              <Link href={`/alumni/portal/people/${m.id}`}>
                <Avatar id={m.id} name={m.name} size={40} ring={m.id === user.id} />
                <span>
                  <b>
                    {m.name} <span className="al-dim">{yy(m.batch)}</span>
                  </b>
                  <small className="al-dim">{m.mentorTopics.join(" · ")}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
