import type { Metadata } from "next";
import Icon from "@/components/alumni/icons";
import { EventCard, PageHead } from "@/components/alumni/portal/ui";
import { requireUser } from "@/lib/alumni/auth";
import { getData } from "@/lib/alumni/store";
import { spanStyle } from "@/lib/alumni/util";

export const metadata: Metadata = { title: "Events" };

export default async function EventsPage() {
  const [user, { alumni, events }] = await Promise.all([requireUser(), getData()]);
  const byId = new Map(alumni.map((a) => [a.id, a]));
  const upcoming = events.filter((e) => !e.past);
  const past = events.filter((e) => e.past).reverse();
  const mine = upcoming.filter((e) => e.attendees.includes(user.id)).length;

  return (
    <div className="al-page">
      <PageHead
        eyebrow="Events & reunions"
        title={<>Come <em>home</em></>}
        lede={mine ? `You’re going to ${mine} upcoming ${mine === 1 ? "event" : "events"}. RSVPs save straight away and seat counts update live.` : "RSVP online: seats are counted live and your batch-mates can see you’re coming."}
      />
      <section className="al-psec" aria-labelledby="ev-up">
        <h2 id="ev-up" className="al-h2s">
          Upcoming <span className="al-dim">· {upcoming.length}</span>
        </h2>
        <div className="al-gridwrap">
          <div className="al-grid">
            {upcoming.map((e, i) => (
              <EventCard key={e.id} e={e} going={e.attendees.includes(user.id)} byId={byId} style={spanStyle(i, upcoming.length, [1, 2, 2, 2])} />
            ))}
          </div>
        </div>
      </section>
      <section className="al-psec" aria-labelledby="ev-past">
        <h2 id="ev-past" className="al-h2s">
          Past gatherings
        </h2>
        <div className="al-gridwrap">
          <ul className="al-grid">
            {past.map((e, i) => (
              <li key={e.id} className="al-past al-glass" style={spanStyle(i, past.length, [1, 2, 2, 2])}>
                <div className="al-past__frames" aria-hidden>
                  <span>Photos after the event</span>
                  <span>
                    <Icon name="play" size={18} /> Video highlights
                  </span>
                  <span />
                </div>
                <h3>{e.title}</h3>
                <p>{e.summary}</p>
                <ul className="al-past__hl">
                  {e.highlights?.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
                <p className="al-mono al-dim">{e.attendees.length + e.baseTaken} attended</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
