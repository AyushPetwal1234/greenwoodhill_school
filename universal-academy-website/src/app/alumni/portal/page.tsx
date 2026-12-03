import Image from "next/image";
import Link from "next/link";
import { ACHIEVEMENTS, BATCHES, CITIES, MENTOR_REQUESTS, SCHOOL_MEMORIES } from "@/content/alumni";
import { img } from "@/content/media";
import { school } from "@/content/school";
import Avatar from "@/components/alumni/Avatar";
import Icon from "@/components/alumni/icons";
import Countdown from "@/components/alumni/portal/Countdown";
import Deck from "@/components/alumni/portal/Deck";
import MiniMap from "@/components/alumni/portal/MiniMap";
import Orbit, { type OrbitRing } from "@/components/alumni/portal/Orbit";
import { KeyHint, PaletteButton } from "@/components/alumni/portal/Palette";
import Rail from "@/components/alumni/portal/Rail";
import RsvpButton from "@/components/alumni/portal/RsvpButton";
import DashMotion from "@/components/alumni/portal/DashMotion";
import Ambient from "@/components/alumni/Ambient";
import Ticker from "@/components/alumni/portal/Ticker";
import { requireUser } from "@/lib/alumni/auth";
import { getData } from "@/lib/alumni/store";
import { cityName, completeness, dayMonth, fmtDate, fmtTime, yy } from "@/lib/alumni/util";
import "./dash.css";

export default async function PortalHome({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [user, { alumni, events, jobs, helps, mentorOffers, now }, sp] = await Promise.all([requireUser(), getData(), searchParams]);
  const byId = new Map(alumni.map((a) => [a.id, a]));
  const listed = alumni.filter((a) => a.privacy.listed && a.id !== user.id);
  const first = user.name.split(" ")[0];
  const welcome = sp.welcome === "1";

  // ── orbit: your batch, then the batches either side ──
  const toNode = (a: (typeof alumni)[number]) => ({ id: a.id, name: a.name, title: a.title, batch: a.batch, place: a.privacy.showCity ? cityName(a.city) : "" });
  const near = (d: number) => [user.batch - d, user.batch + d].filter((b) => BATCHES.includes(b));
  const mates = listed.filter((a) => a.batch === user.batch);
  const rings: OrbitRing[] = [
    { batches: [user.batch], people: mates.map(toNode) },
    { batches: near(1), people: listed.filter((a) => near(1).includes(a.batch)).map(toNode) },
    { batches: near(2), people: listed.filter((a) => near(2).includes(a.batch)).map(toNode) },
  ].filter((r, i) => i === 0 || r.people.length > 0);

  // ── hero numbers ──
  const year = Number(new Date(now).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", year: "numeric" }));
  const years = Math.max(0, year - user.batch);
  const batchCities = new Set(mates.concat(user).filter((a) => a.privacy.showCity).map((a) => a.city));
  const batchCountries = new Set([...batchCities].map((c) => CITIES.find((x) => x.id === c)?.country));
  const mentors = alumni.filter((a) => a.mentor).length;

  // ── next event ──
  const next = events.find((e) => !e.past);
  const going = next ? next.attendees.includes(user.id) : false;
  const dm = next ? dayMonth(next.date) : null;
  const faces = next ? next.attendees.map((id) => byId.get(id)).filter((a): a is NonNullable<typeof a> => !!a && a.id !== user.id).slice(0, 5) : [];

  // ── footprint ──
  const { pct, missing } = completeness(user);
  const helped = Object.values(helps).filter((l) => l.includes(user.id)).length;
  const goingTo = events.filter((e) => !e.past && e.attendees.includes(user.id)).length;
  const offer = mentorOffers[user.id];
  const isMentor = user.mentor || !!offer;
  const topics = offer?.topics ?? user.mentorTopics;
  const circ = 2 * Math.PI * 42;

  // ── deck, memory, ticker, jobs ──
  const requests = MENTOR_REQUESTS.map((r) => ({ ...r, helping: (helps[r.id] ?? []).includes(user.id), count: (helps[r.id] ?? []).length }));
  const doy = Math.floor((now - Date.UTC(year, 0, 0)) / 86_400_000);
  const memKey = SCHOOL_MEMORIES[doy % SCHOOL_MEMORIES.length];
  const memory = img(memKey);
  const ticker = ACHIEVEMENTS.map((x) => {
    const a = byId.get(x.alumnusId);
    return a ? { id: x.id, kind: x.kind, date: fmtDate(x.date, { day: "numeric", month: "short" }), text: x.text, person: { id: a.id, name: a.name, yy: yy(a.batch) } } : null;
  }).filter((x) => x !== null);
  const rail = jobs.slice(0, 8);

  return (
    <DashMotion className="al-page ob-page ob-arm">
      <noscript>
        <style>{`.ob-arm .ob-hero, .ob-arm .ob-tile { visibility: visible !important; }`}</style>
      </noscript>

      {/* ───────── hero: greeting + batch orbit ───────── */}
      <section className="ob-hero" aria-labelledby="ob-hello">
        <Ambient sweep />
        <div className="ob-hero__text">
          <p className="al-eyebrow">
            {welcome ? "Account created · demo approval" : `Class of ${user.batch} · ${user.stream}`}
          </p>
          <h1 id="ob-hello" className="ob-hello">
            {welcome ? "Welcome to the network, " : "Welcome back, "}
            <em>{first}.</em>
          </h1>

          <div className="ob-years">
            <svg className="ob-years__svg" viewBox="0 0 200 120" aria-hidden>
              <text x="4" y="100">
                {years > 0 ? years : yy(user.batch)}
              </text>
            </svg>
            <p>
              <b>{years === 0 ? "Your first year as an alumnus" : years === 1 ? `year since you left ${school.short}` : `years since you left ${school.short}`}</b>
              <span className="al-dim">
                <span className="sr-only">{years > 0 ? `${years} ${years === 1 ? "year" : "years"} since you left. ` : ""}</span>
                Passed out in {user.batch} · {school.fullName}
              </span>
            </p>
          </div>

          <ul className="ob-chips" aria-label="Your network at a glance">
            <li>
              <b data-count={mates.length}>{mates.length}</b> batch-mates here
            </li>
            <li>
              <b data-count={batchCities.size}>{batchCities.size}</b> {batchCities.size === 1 ? "city" : "cities"} · <b data-count={batchCountries.size}>{batchCountries.size}</b> {batchCountries.size === 1 ? "country" : "countries"}
            </li>
            <li>
              <b data-count={mentors}>{mentors}</b> alumni mentor
            </li>
            <li>
              <b data-count={alumni.length}>{alumni.length}</b> in the network
            </li>
          </ul>

          <div className="ob-hero__cta">
            <Link href={`/alumni/portal/batch/${user.batch}`} className="al-btn al-btn--gold al-btn--sm">
              Your batch page <Icon name="arrow" size={15} />
            </Link>
            <PaletteButton className="al-btn al-btn--ghost al-btn--sm ob-hero__search">
              <Icon name="search" size={16} /> Search the network <KeyHint />
            </PaletteButton>
          </div>
        </div>

        <div className="ob-hero__orbit">
          <h2 className="sr-only">Your batch orbit</h2>
          <Orbit me={{ id: user.id, name: user.name, batch: user.batch }} rings={rings} />
        </div>
      </section>

      {/* ───────── bento ───────── */}
      <div className="ob-bentowrap">
        <div className="ob-bento">
          {/* next event: a ticket */}
          <section className="ob-tile ob-ticket" aria-labelledby="ob-ticket-title">
            {next && dm ? (
              <>
                <div className="ob-ticket__main">
                  <div className="ob-tile__head">
                    <p className="ob-kicker">Next up</p>
                    <span className="al-tag al-tag--gold">{next.kind}</span>
                  </div>
                  <div className="ob-ticket__date">
                    <span className="ob-ticket__day">{dm.day}</span>
                    <span className="al-mono">
                      {dm.month}
                      <br />
                      {dm.weekday}
                    </span>
                  </div>
                  <h2 id="ob-ticket-title" className="ob-ticket__title">
                    {next.title}
                  </h2>
                  <p className="ob-ticket__where">
                    <Icon name={next.online ? "globe" : "pin"} size={15} />
                    <span>
                      {next.venue} · {fmtTime(next.date)}
                      {next.end ? ` – ${fmtTime(next.end)}` : ""}
                    </span>
                  </p>
                  <Countdown to={next.date} serverNow={now} />
                  {faces.length > 0 && (
                    <div className="al-faces ob-ticket__faces" aria-label={`Going: ${faces.map((f) => f.name).join(", ")}`}>
                      {faces.map((f) => (
                        <Avatar key={f.id} id={f.id} name={f.name} size={26} />
                      ))}
                      <span className="al-mono al-dim">{next.attendees.length} alumni going</span>
                    </div>
                  )}
                </div>
                <div className="ob-ticket__stub">
                  <p className="ob-ticket__admit al-mono" aria-hidden>
                    Admit one · {yy(user.batch)}
                  </p>
                  <span className="ob-ticket__code" aria-hidden />
                  <RsvpButton eventId={next.id} going={going} taken={next.taken} capacity={next.capacity} title={next.title} />
                  <Link href="/alumni/portal/events" className="al-link">
                    All events <Icon name="arrow" size={14} />
                  </Link>
                </div>
              </>
            ) : (
              <div className="ob-ticket__main">
                <p className="ob-kicker">Next up</p>
                <h2 id="ob-ticket-title" className="ob-ticket__title">
                  No events scheduled yet
                </h2>
                <Link href="/alumni/portal/events" className="al-link">
                  Past gatherings <Icon name="arrow" size={14} />
                </Link>
              </div>
            )}
          </section>

          {/* mentoring requests as a deck */}
          <section className="ob-tile ob-decktile" aria-labelledby="ob-deck-title">
            <div className="ob-tile__head">
              <div>
                <p className="ob-kicker">Students asking</p>
                <h2 id="ob-deck-title" className="ob-tile__title">
                  Can you help?
                </h2>
              </div>
              <span className="ob-hint al-mono" aria-hidden>
                ← skip · help →
              </span>
            </div>
            <Deck requests={requests} />
            <p className="ob-fine">Students are minors: only class and stream are shown. The school makes the first introduction.</p>
          </section>

          {/* your footprint */}
          <section className="ob-tile ob-foot" aria-labelledby="ob-foot-title">
            <div className="ob-tile__head">
              <div>
                <p className="ob-kicker">Your footprint</p>
                <h2 id="ob-foot-title" className="ob-tile__title">
                  What you give back
                </h2>
              </div>
            </div>
            <div className="ob-foot__body">
              <div className="ob-meter" role="img" aria-label={`Profile ${pct}% complete`}>
                <svg viewBox="0 0 100 100" aria-hidden>
                  <defs>
                    <linearGradient id="ob-ring-g" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#f1c68d" />
                      <stop offset="1" stopColor="#ef6136" />
                    </linearGradient>
                  </defs>
                  <circle cx="50" cy="50" r="42" className="ob-meter__bg" />
                  <circle cx="50" cy="50" r="42" className="ob-meter__fg" strokeDasharray={`${((circ * pct) / 100).toFixed(1)} ${circ.toFixed(1)}`} />
                </svg>
                <span>
                  <b>
                    <span data-count={pct}>{pct}</span>%
                  </b>
                  <small>profile</small>
                </span>
              </div>
              <dl className="ob-foot__stats">
                <div>
                  <dt>Students you offered to help</dt>
                  <dd data-count={helped}>{helped}</dd>
                </div>
                <div>
                  <dt>Events you’re going to</dt>
                  <dd data-count={goingTo}>{goingTo}</dd>
                </div>
              </dl>
            </div>
            {isMentor ? (
              <p className="ob-foot__mentor">
                <Icon name="hands" size={16} />
                <span>
                  Mentoring in {topics.length ? topics.slice(0, 2).join(" & ") : "career choices"}.{" "}
                  <Link href="/alumni/portal/mentoring" className="al-link">
                    Your offer <Icon name="arrow" size={13} />
                  </Link>
                </span>
              </p>
            ) : (
              <p className="ob-foot__mentor">
                <Icon name="hands" size={16} />
                <span>
                  One hour a term helps a Class XII student choose.{" "}
                  <Link href="/alumni/portal/mentoring" className="al-link">
                    Offer to mentor <Icon name="arrow" size={13} />
                  </Link>
                </span>
              </p>
            )}
            {pct < 100 && (
              <p className="ob-fine">
                Missing: {missing.slice(0, 3).join(", ")}.{" "}
                <Link href="/alumni/portal/me" className="al-link">
                  Finish profile
                </Link>
              </p>
            )}
          </section>

          {/* where your batch is */}
          <section className="ob-tile ob-maptile" aria-labelledby="ob-map-title">
            <div className="ob-tile__head">
              <div>
                <p className="ob-kicker">Class of {user.batch}</p>
                <h2 id="ob-map-title" className="ob-tile__title">
                  Where your batch is
                </h2>
              </div>
              <Link href={`/alumni/portal/directory?batch=${user.batch}`} className="al-link">
                Directory <Icon name="arrow" size={14} />
              </Link>
            </div>
            <MiniMap alumni={alumni} batch={user.batch} from={user.privacy.showCity ? user.city : undefined} />
          </section>

          {/* on this day: a real school photo */}
          <figure className="ob-tile ob-memory">
            <div className="ob-memory__img">
              <Image src={memory.src} alt={memory.alt} fill sizes="(min-width: 1200px) 30vw, (min-width: 700px) 50vw, 100vw" />
            </div>
            <figcaption>
              <p className="ob-kicker">From the school’s album · today’s memory</p>
              <p className="ob-memory__cap">{memory.alt}</p>
              <Link href="/alumni/portal/gallery" className="al-link">
                School memories <Icon name="arrow" size={14} />
              </Link>
            </figcaption>
          </figure>

          {/* achievements ticker */}
          <section className="ob-tile ob-achtile" aria-labelledby="ob-ach-title">
            <div className="ob-tile__head">
              <div>
                <p className="ob-kicker">Network news</p>
                <h2 id="ob-ach-title" className="ob-tile__title">
                  Achievements
                </h2>
              </div>
            </div>
            <Ticker items={ticker} />
          </section>

          {/* jobs rail */}
          <section className="ob-tile ob-jobstile" aria-labelledby="ob-jobs-title">
            <div className="ob-tile__head">
              <div>
                <p className="ob-kicker">Posted by alumni</p>
                <h2 id="ob-jobs-title" className="ob-tile__title">
                  Opportunities
                </h2>
              </div>
              <Link href="/alumni/portal/jobs" className="al-link">
                All jobs <Icon name="arrow" size={14} />
              </Link>
            </div>
            <Rail label="opportunities">
              {rail.map((j) => {
                const poster = byId.get(j.postedBy);
                return (
                  <li key={j.id} className="ob-job">
                    <Link href={`/alumni/portal/jobs#job-${j.id}`} className="ob-job__a">
                      <span className="ob-job__top">
                        <span className="al-tag" data-type={j.type}>
                          {j.type}
                        </span>
                        {j.remote && <span className="al-tag">Remote</span>}
                      </span>
                      <b className="ob-job__title">{j.title}</b>
                      <span className="ob-job__co">
                        {j.company} · <span className="al-dim">{j.location}</span>
                      </span>
                      <span className="ob-job__foot al-mono al-dim">
                        {poster && <Avatar id={poster.id} name={poster.name} size={20} />}
                        {poster ? `${poster.name.split(" ")[0]} ${yy(poster.batch)}` : "Alumni office"}
                        {j.deadline ? ` · by ${fmtDate(j.deadline, { day: "numeric", month: "short" })}` : ""}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </Rail>
          </section>
        </div>
      </div>
    </DashMotion>
  );
}
