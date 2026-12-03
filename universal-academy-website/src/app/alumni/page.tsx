import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ACHIEVEMENTS, ALUMNI_OFFICE, BATCHES, DISTINGUISHED, MENTOR_REQUESTS, NEWS, NEWSLETTER, SCHOOL_MEMORIES, STORIES, cityById } from "@/content/alumni";
import { brand, img } from "@/content/media";
import { school } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import Avatar from "@/components/alumni/Avatar";
import Constellation, { type BatchStars } from "@/components/alumni/Constellation";
import WorldMap from "@/components/alumni/WorldMap";
import Icon, { SocialIcon } from "@/components/alumni/icons";
import { CountUp, InView } from "@/components/alumni/motion";
import { QueryForm, SubscribeForm } from "@/components/alumni/PublicForms";
import { currentUser } from "@/lib/alumni/auth";
import { getConcept } from "@/lib/concept-server";
import { CONCEPT_META, conceptHome } from "@/lib/concept";
import { getData } from "@/lib/alumni/store";
import { dayMonth, fmtDate, fmtTime, spanStyle, yy } from "@/lib/alumni/util";

export const metadata: Metadata = { title: "Alumni network" };

export default async function AlumniLanding() {
  const [{ alumni, events }, user, concept] = await Promise.all([getData(), currentUser(), getConcept()]);
  const home = conceptHome(concept);
  const byId = new Map(alumni.map((a) => [a.id, a]));
  const upcoming = events.filter((e) => !e.past);
  const past = events.filter((e) => e.past);
  const mentors = alumni.filter((a) => a.mentor).length;
  const countries = new Set(alumni.map((a) => cityById(a.city)?.country ?? "")).size;

  const sky: BatchStars[] = BATCHES.map((b) => {
    const list = alumni.filter((a) => a.batch === b);
    return { batch: b, count: list.length, names: list.map((a) => a.name), cities: [...new Set(list.map((a) => cityById(a.city)?.name ?? a.city))] };
  });

  const portalHref = user ? "/alumni/portal" : "/alumni/login";

  return (
    <>
      <header className="al-top">
        <Link href="/alumni" className="al-brand" aria-label={`${school.name} alumni, home`}>
          <Image src={brand.crest.src} width={34} height={35} alt="" priority />
          <span>
            <b>{school.short} Alumni</b>
            <small>{school.fullName}</small>
          </span>
        </Link>
        <nav aria-label="Alumni sections" className="al-top__nav">
          <a href="#spotlight">Spotlight</a>
          <a href="#stories">Stories</a>
          <a href="#events">Events</a>
          <a href="#map">Map</a>
          <a href="#connect">Connect</a>
        </nav>
        <div className="al-top__cta">
          <Link href={home} className="al-top__home">
            <Icon name="arrow" size={14} style={{ transform: "rotate(180deg)" }} /> {concept ? "School website" : "All directions"}
          </Link>
          {user ? (
            <Link href="/alumni/portal" className="al-btn al-btn--gold al-btn--sm">
              Open portal <Icon name="arrow" size={16} />
            </Link>
          ) : (
            <>
              <Link href="/alumni/login" className="al-btn al-btn--ghost al-btn--sm">
                Sign in
              </Link>
              <Link href="/alumni/login?join=1" className="al-btn al-btn--gold al-btn--sm">
                Join
              </Link>
            </>
          )}
        </div>
      </header>

      <main id="al-main">
        {/* 1 · Intro + constellation */}
        <section className="al-hero" aria-labelledby="al-hero-title">
          <div className="al-hero__copy">
            <p className="al-eyebrow">{school.fullName} · Alumni network</p>
            <h1 id="al-hero-title" className="al-h1">
              Every batch <em>is a constellation.</em>
            </h1>
            <p className="al-lede">
              Leaving Class XII isn’t goodbye. The alumni network is a lifelong association with the school, your batch-mates and the students who come through the gates at
              Mothrowala after you.
            </p>
            <div className="al-hero__cta">
              <Link href={user ? "/alumni/portal" : "/alumni/login?join=1"} className="al-btn al-btn--gold">
                {user ? `Welcome back, ${user.name.split(" ")[0]}` : "Join the network"} <Icon name="arrow" size={18} />
              </Link>
              {!user && (
                <Link href="/alumni/login" className="al-btn al-btn--ghost">
                  Sign in to the portal
                </Link>
              )}
            </div>
            <dl className="al-stats">
              <div>
                <dt>Alumni</dt>
                <dd>
                  <CountUp value={alumni.length} />
                </dd>
              </div>
              <div>
                <dt>Batches</dt>
                <dd>
                  <CountUp value={BATCHES.length} />
                </dd>
              </div>
              <div>
                <dt>Countries</dt>
                <dd>
                  <CountUp value={countries} />
                </dd>
              </div>
              <div>
                <dt>Mentors</dt>
                <dd>
                  <CountUp value={mentors} />
                </dd>
              </div>
            </dl>
          </div>
          <div className="al-hero__sky">
            <Constellation batches={sky} total={alumni.length} />
          </div>
        </section>

        {/* Lifelong association */}
        <InView as="section" className="al-sec al-pillars" aria-labelledby="al-why">
          <p className="al-statement al-rv" id="al-why">
            You leave in Class XII. <em>You stay part of Greenwood for life.</em>
          </p>
          <div className="al-gridwrap">
            <ul className="al-grid">
              {[
                { icon: "users" as const, title: "Stay close", text: "Batch pages, reunions and a directory that respects your privacy settings." },
                { icon: "hands" as const, title: "Give back", text: "Mentor students, give a career talk or a guest lecture at school." },
                { icon: "briefcase" as const, title: "Grow together", text: "Jobs and internships posted by alumni, and the quarterly e-bulletin." },
              ].map((p, i, all) => (
                <li key={p.title} className="al-pillar al-glass al-rv" style={{ ...spanStyle(i, all.length, [1, 3, 3, 3]), ["--i" as string]: i }}>
                  <Icon name={p.icon} size={26} />
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </InView>

        {/* 4 · Distinguished alumni */}
        <InView as="section" className="al-sec" id="spotlight" aria-labelledby="al-dist-title">
          <div className="al-sec__head">
            <p className="al-eyebrow">Spotlight · Distinguished alumni</p>
            <h2 id="al-dist-title" className="al-h2">
              Six who <em>lit the way</em>
            </h2>
            <p className="al-lede">Demo profiles showing how the school can honour its alumni. In the real portal the school chooses and verifies every name.</p>
          </div>
          <div className="al-gridwrap">
            <ul className="al-grid">
              {DISTINGUISHED.map((d, i) => {
                const a = byId.get(d.id)!;
                return (
                  <li key={d.id} className="al-dist al-glass al-rv" style={{ ...spanStyle(i, DISTINGUISHED.length, [1, 2, 3, 3]), ["--i" as string]: i }}>
                    <span className="al-dist__num" aria-hidden>
                      {yy(a.batch)}
                    </span>
                    <div className="al-dist__who">
                      <Avatar id={a.id} name={a.name} size={64} ring />
                      <div>
                        <h3>{a.name}</h3>
                        <p className="al-mono">Class of {a.batch} · {a.profession}</p>
                      </div>
                    </div>
                    <p className="al-dist__desig">{d.designation}</p>
                    <p className="al-dist__cite">{d.citation}</p>
                    <ul className="al-dist__list">
                      {d.achievements.map((x) => (
                        <li key={x}>
                          <Icon name="star" size={14} /> {x}
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </div>
        </InView>

        {/* 5 · Achievements feed */}
        <InView as="section" className="al-sec al-split" aria-labelledby="al-feed-title">
          <div className="al-sec__head">
            <p className="al-eyebrow">Alumni achievements</p>
            <h2 id="al-feed-title" className="al-h2">
              News from <em>every batch</em>
            </h2>
            <p className="al-lede">Promotions, degrees, awards and milestones, shared by alumni from the portal.</p>
            <Link href={portalHref} className="al-btn al-btn--ghost">
              Share your news <Icon name="arrow" size={16} />
            </Link>
          </div>
          <ol className="al-feed">
            {ACHIEVEMENTS.slice(0, 7).map((x, i) => {
              const a = byId.get(x.alumnusId)!;
              return (
                <li key={x.id} className="al-feed__item al-rv" style={{ ["--i" as string]: i }}>
                  <Avatar id={a.id} name={a.name} size={40} />
                  <p>
                    <b>{a.name}</b> <span className="al-dim">({yy(a.batch)})</span> {x.text}
                  </p>
                  <span className="al-feed__meta">
                    <span className="al-tag">{x.kind}</span>
                    <time dateTime={x.date}>{fmtDate(x.date, { day: "numeric", month: "short" })}</time>
                  </span>
                </li>
              );
            })}
          </ol>
        </InView>

        {/* World map */}
        <section className="al-sec" id="map">
          <WorldMap alumni={alumni} />
        </section>

        {/* Batch-wise */}
        <InView as="section" className="al-sec al-batches" aria-labelledby="al-batches-title">
          <div className="al-sec__head">
            <p className="al-eyebrow">Batch-wise pages</p>
            <h2 id="al-batches-title" className="al-h2">
              Find <em>your year</em>
            </h2>
            <p className="al-lede">Every batch has its own page: classmates, batch reps, the next reunion and the class photo.</p>
          </div>
          <ul className="al-batches__row" aria-label="Batches">
            {[...BATCHES].reverse().map((b) => (
              <li key={b}>
                <Link href={`/alumni/portal/batch/${b}`} className="al-batchnum">
                  <span className="al-batchnum__yy">{yy(b)}</span>
                  <span className="al-batchnum__meta">
                    Class of {b} · {sky.find((s) => s.batch === b)?.count ?? 0}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </InView>

        {/* 7 · Stories */}
        <InView as="section" className="al-sec" id="stories" aria-labelledby="al-stories-title">
          <div className="al-sec__head">
            <p className="al-eyebrow">Stories</p>
            <h2 id="al-stories-title" className="al-h2">
              Where are they <em>now?</em>
            </h2>
            <p className="al-lede">Career journeys, life after school and the memories alumni still carry from Mothrowala.</p>
          </div>
          <div className="al-gridwrap">
            <ul className="al-grid">
              {STORIES.map((s, i) => {
                const a = byId.get(s.alumnusId)!;
                return (
                  <li key={s.slug} className="al-rv" style={{ ...spanStyle(i, STORIES.length, [1, 2, 4, 4]), ["--i" as string]: i % 4 }}>
                    <Link href={`/alumni/stories/${s.slug}`} className="al-story al-glass">
                      <span className="al-story__kind" data-kind={s.kind}>
                        {s.kind}
                      </span>
                      <h3>{s.title}</h3>
                      <p>{s.dek}</p>
                      <span className="al-story__by">
                        <Avatar id={a.id} name={a.name} size={30} />
                        <span>
                          {a.name} <span className="al-dim">{yy(a.batch)}</span>
                        </span>
                        <span className="al-story__min">{s.minutes} min</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </InView>

        {/* 6 · Events & reunions */}
        <InView as="section" className="al-sec" id="events" aria-labelledby="al-events-title">
          <div className="al-sec__head">
            <p className="al-eyebrow">Events & reunions</p>
            <h2 id="al-events-title" className="al-h2">
              Come <em>home</em> for an evening
            </h2>
            <p className="al-lede">RSVP from the portal. Seats are counted live.</p>
          </div>
          <div className="al-gridwrap">
            <ul className="al-grid">
              {upcoming.map((e, i) => {
                const dm = dayMonth(e.date);
                const pct = Math.round((e.taken / e.capacity) * 100);
                return (
                  <li key={e.id} className="al-ev al-glass al-rv" style={{ ...spanStyle(i, upcoming.length, [1, 2, 2, 4]), ["--i" as string]: i }}>
                    <div className="al-ev__date">
                      <span className="al-ev__day">{dm.day}</span>
                      <span className="al-mono">
                        {dm.month} · {dm.weekday}
                      </span>
                    </div>
                    <span className="al-tag">{e.kind}</span>
                    <h3>{e.title}</h3>
                    <p className="al-ev__where">
                      <Icon name={e.online ? "globe" : "pin"} size={15} /> {e.venue} · {fmtTime(e.date)}
                    </p>
                    <div className="al-seats" aria-label={`${e.taken} of ${e.capacity} seats taken`}>
                      <span style={{ width: `${pct}%` }} />
                    </div>
                    <p className="al-mono al-dim">
                      {e.taken} of {e.capacity} seats taken
                    </p>
                    <Link href={user ? "/alumni/portal/events" : "/alumni/login"} className="al-btn al-btn--ghost al-btn--sm">
                      RSVP <Icon name="arrow" size={15} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <h3 className="al-h3">Past gatherings</h3>
          <div className="al-gridwrap">
            <ul className="al-grid">
              {past.map((e, i) => (
                <li key={e.id} className="al-past al-glass al-rv" style={{ ...spanStyle(i, past.length, [1, 2, 2, 2]), ["--i" as string]: i }}>
                  <div className="al-past__frames" aria-hidden>
                    <span>Photos after the event</span>
                    <span>
                      <Icon name="play" size={18} /> Video highlights
                    </span>
                    <span />
                  </div>
                  <p className="al-mono al-dim">
                    {fmtDate(e.date)} · {e.venue}
                  </p>
                  <h4>{e.title}</h4>
                  <p>{e.summary}</p>
                  <ul className="al-past__hl">
                    {e.highlights?.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                  <p className="al-note">Photos and video from this event are added after the school’s photographer shares them.</p>
                </li>
              ))}
            </ul>
          </div>
        </InView>

        {/* 8 · Alumni interaction */}
        <InView as="section" className="al-sec" id="mentoring" aria-labelledby="al-give-title">
          <div className="al-sec__head">
            <p className="al-eyebrow">Alumni interaction</p>
            <h2 id="al-give-title" className="al-h2">
              Pass the <em>light</em> on
            </h2>
            <p className="al-lede">The most useful thing an alumnus can give a Class XII student is an honest hour.</p>
          </div>
          <div className="al-gridwrap">
            <ul className="al-grid">
              {[
                { icon: "hands" as const, title: "Mentoring students", stat: mentors, unit: "mentors", text: `${MENTOR_REQUESTS.length} open requests from Classes XI and XII on careers, colleges and exams.` },
                { icon: "compass" as const, title: "Career sessions", stat: upcoming.filter((e) => e.kind === "Career session" || e.kind === "Webinar").length, unit: "coming up", text: "Career Day on 28 November and an online panel on studying abroad." },
                { icon: "mic" as const, title: "Guest lectures", stat: 12, unit: "requests a year", text: "Teachers invite alumni into the classroom: law, medicine, design, the forces." },
              ].map((g, i, all) => (
                <li key={g.title} className="al-give al-glass al-rv" style={{ ...spanStyle(i, all.length, [1, 3, 3, 3]), ["--i" as string]: i }}>
                  <Icon name={g.icon} size={26} />
                  <p className="al-give__stat">
                    <CountUp value={g.stat} /> <span>{g.unit}</span>
                  </p>
                  <h3>{g.title}</h3>
                  <p>{g.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="al-center">
            <Link href={user ? "/alumni/portal/mentoring" : "/alumni/login"} className="al-btn al-btn--gold">
              Offer to mentor <Icon name="arrow" size={18} />
            </Link>
            {concept && (
              <Link href={`/${concept}/student`} className="al-btn al-btn--ghost">
                I’m a student: ask for a mentor
              </Link>
            )}
          </div>
        </InView>

        {/* Gallery */}
        <InView as="section" className="al-sec" aria-labelledby="al-gal-title">
          <div className="al-sec__head">
            <p className="al-eyebrow">Gallery</p>
            <h2 id="al-gal-title" className="al-h2">
              School <em>memories</em>
            </h2>
            <p className="al-lede">Real photographs from the school’s own collection, with their real captions. Reunion photos and videos are added after each event.</p>
          </div>
          <ul className="al-mem">
            {SCHOOL_MEMORIES.slice(0, 6).map((k, i) => {
              const m = img(k);
              return (
                <li key={k} className="al-mem__item al-rv" style={{ ["--i" as string]: i }}>
                  <Image src={m.src} alt={m.alt} width={m.width} height={m.height} sizes="(min-width: 1024px) 33vw, (min-width: 560px) 50vw, 100vw" />
                  <span className="al-mem__cap">{m.alt}</span>
                </li>
              );
            })}
          </ul>
          <div className="al-center">
            <Link href={user ? "/alumni/portal/gallery" : "/alumni/login"} className="al-btn al-btn--ghost">
              Open the full gallery <Icon name="arrow" size={16} />
            </Link>
          </div>
        </InView>

        {/* 9 · News + newsletter */}
        <InView as="section" className="al-sec" aria-labelledby="al-news-title">
          <div className="al-sec__head">
            <p className="al-eyebrow">News & e-bulletin</p>
            <h2 id="al-news-title" className="al-h2">
              The <em>alumni bulletin</em>
            </h2>
          </div>
          <div className="al-newsgrid">
            <ul className="al-news">
              {NEWS.map((n, i) => (
                <li key={n.id} className="al-rv" style={{ ["--i" as string]: i }}>
                  <p className="al-mono al-dim">
                    <span className="al-tag">{n.tag}</span> {fmtDate(n.date)}
                  </p>
                  <h3>{n.title}</h3>
                  <p>{n.body}</p>
                </li>
              ))}
            </ul>
            <div className="al-bulletin al-glass al-rv">
              <p className="al-eyebrow">
                Issue {String(NEWSLETTER[0].no).padStart(2, "0")} · {fmtDate(NEWSLETTER[0].date, { month: "long", year: "numeric" })}
              </p>
              <h3 className="al-bulletin__title">{NEWSLETTER[0].title}</h3>
              <p>{NEWSLETTER[0].lead}</p>
              <ul>
                {NEWSLETTER[0].sections.map((s) => (
                  <li key={s.heading}>{s.heading}</li>
                ))}
              </ul>
              <SubscribeForm />
              <Link href={user ? "/alumni/portal/newsletter" : "/alumni/login"} className="al-link">
                Read the archive <Icon name="arrow" size={14} />
              </Link>
            </div>
          </div>
        </InView>

        {/* 10 · Connect */}
        <InView as="section" className="al-sec al-connect" id="connect" aria-labelledby="al-connect-title">
          <div className="al-sec__head">
            <p className="al-eyebrow">Connect</p>
            <h2 id="al-connect-title" className="al-h2">
              Write to the <em>alumni office</em>
            </h2>
            <p className="al-lede">Questions about reunions, certificates, mentoring or updating your details.</p>
            <ul className="al-contact">
              <li>
                <Icon name="mail" size={18} />
                <span>
                  {ALUMNI_OFFICE.email} <Placeholder status="placeholder" label="To confirm" />
                </span>
              </li>
              <li>
                <Icon name="phone" size={18} />
                <a href={`tel:${school.phones[0].replace(/\s/g, "")}`}>{school.phones[0]}</a>
              </li>
              <li>
                <Icon name="pin" size={18} />
                <span>
                  {school.address.line1}, {school.address.line2}
                </span>
              </li>
            </ul>
            <ul className="al-social" aria-label="Follow the school">
              {school.social.map((s) =>
                s.href ? (
                  <li key={s.name}>
                    <a href={s.href} target="_blank" rel="noreferrer" aria-label={`${s.name} (opens in a new tab)`}>
                      <SocialIcon name={s.name} />
                    </a>
                  </li>
                ) : (
                  <li key={s.name}>
                    <span aria-label={`${s.name}: link to come from the school`} title="Link to come from the school">
                      <SocialIcon name={s.name} />
                    </span>
                  </li>
                ),
              )}
            </ul>
          </div>
          <QueryForm />
        </InView>

        <section className="al-sec al-final" aria-labelledby="al-final-title">
          <span className="al-final__num" aria-hidden>
            {school.short}
          </span>
          <h2 id="al-final-title" className="al-h2">
            Your star is <em>still on the map.</em>
          </h2>
          <p className="al-lede">Register in two minutes. The school confirms your batch, then the whole network opens up.</p>
          <div className="al-hero__cta">
            <Link href={user ? "/alumni/portal" : "/alumni/login?join=1"} className="al-btn al-btn--gold">
              {user ? "Open the portal" : "Join the network"} <Icon name="arrow" size={18} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="al-foot">
        <p>
          © {new Date().getFullYear()} {school.fullName} · Alumni network demo
        </p>
        <nav aria-label="Demo">
          {concept && <Link href={home}>Back to the school website ({CONCEPT_META[concept].key})</Link>}
          <Link href="/">All three homepage directions</Link>
          <Link href="/alumni/login">Portal sign-in</Link>
        </nav>
      </footer>
    </>
  );
}
