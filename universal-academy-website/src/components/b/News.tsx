import Image from "next/image";
import { events, news } from "@/content/school";
import { img } from "@/content/media";
import { RevealSection } from "./Reveal";
import { IArrowUR, ICalendar } from "./icons";

const NEWS_IMG: Record<string, string> = {
  Admissions: "students-line",
  Notice: "students-assembly",
  Achievements: "award-ranking",
  Transport: "bus-fleet",
  Exams: "class-writing",
  Fees: "film-campus",
};
const NEWS_FALLBACK = ["class-writing", "library-books", "film-lab-hands", "film-campus"];
/** One photo per notice, by tag, without repeating a photo on the board. */
const NEWS_IMAGES = (() => {
  const used = new Set<string>();
  return news.map((n) => {
    let k = NEWS_IMG[n.tag];
    if (!k || used.has(k)) k = (/book/i.test(n.title) && !used.has("library") ? "library" : NEWS_FALLBACK.find((f) => !used.has(f))) ?? "film-campus";
    used.add(k);
    return k;
  });
})();

/** Event photos by kind of date. */
const EVENT_IMG: Record<string, string> = {
  PTM: "event-ptm",
  Admissions: "class-primary",
  Holiday: "film-campus",
  Assembly: "students-assembly",
  Notice: "class-writing",
  Event: "march-flags",
};
const EV_COLORS = ["#fff", "var(--sand)", "var(--sage)", "var(--mist)"];

function EventCard({ e, k, dupe }: { e: (typeof events)[number]; k: number; dupe?: boolean }) {
  const m = img(EVENT_IMG[e.kind] ?? "film-campus");
  return (
    <li className="ev-card" data-dupe={dupe ? "" : undefined} aria-hidden={dupe || undefined}>
      <div className="relative h-[170px] overflow-hidden">
        <Image src={m.src} alt={dupe ? "" : m.alt} fill sizes="300px" className="object-cover" />
        <div className="ev-date" style={{ "--c": EV_COLORS[k % EV_COLORS.length] } as React.CSSProperties}>
          <b>{e.day}</b>
          <span>{e.month}</span>
        </div>
      </div>
      <div className="p-4">
        <span className="b-mono text-[11px] uppercase tracking-[0.12em] text-[var(--green)]">{e.kind}</span>
        <p className="b-display mt-1 text-[20px] leading-[1.05]">{e.title}</p>
        <p className="mt-1 text-[13px] opacity-70">{e.detail}</p>
      </div>
    </li>
  );
}

export default function News() {
  return (
    <RevealSection id="news" className="b-section pb-0" aria-labelledby="b-news-title">
      <div className="b-wrap">
        <div className="grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="b-eyebrow" data-reveal="up">
              News &amp; announcements
            </p>
            <h2 id="b-news-title" className="b-h2 mt-5" data-split>
              On the notice board.
            </h2>
          </div>
          <p className="b-lead opacity-80 lg:col-span-5" data-reveal="up">
            Circulars, timings and admissions, all in one place. Older notices move to the archive.
          </p>
        </div>

        <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:grid-rows-2 lg:h-[clamp(520px,42vw,900px)]">
          {news.map((n, i) => {
            const m = img(NEWS_IMAGES[i]);
            return (
              <li key={n.title} className={i === 0 ? "md:col-span-2 lg:col-span-6 lg:row-span-2" : "lg:col-span-3"} data-reveal="up">
                <a href="#news" data-cursor="Read" className={`icard h-full ${i === 0 ? "min-h-[360px]" : "min-h-[240px]"}`}>
                  <Image
                    src={m.src}
                    alt={m.alt}
                    fill
                    sizes={i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw"}
                  />
                  <span className="icard-tag b-chip border-transparent" style={{ background: i === 0 ? "var(--sun)" : "var(--chalk)" }}>
                    {n.tag}
                  </span>
                  <span className="icard-tag left-auto right-3.5 grid size-10 place-items-center rounded-full bg-white/90 text-[var(--ink)]" aria-hidden>
                    <IArrowUR size={18} />
                  </span>
                  <span className="icard-body">
                    <span className={`icard-title ${i === 0 ? "text-[clamp(28px,2.6vw,56px)]" : ""}`}>{n.title}</span>
                    <span className="icard-line">{i === 0 ? n.body : n.date}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-[clamp(56px,7vw,140px)]">
        <div className="b-wrap flex flex-wrap items-end justify-between gap-4">
          <h3 className="b-display flex items-center gap-3 text-[clamp(28px,3vw,60px)]">
            <ICalendar size={32} /> Coming up
          </h3>
          <p className="b-mono text-[12px] uppercase tracking-[0.12em] opacity-70">Key dates, some to confirm · hover to pause</p>
        </div>
        <div className="ev-strip mt-6" tabIndex={0} aria-label="Upcoming events">
          <ul className="ev-row">
            {events.map((e, k) => (
              <EventCard key={e.date} e={e} k={k} />
            ))}
            {events.map((e, k) => (
              <EventCard key={`d-${e.date}`} e={e} k={k} dupe />
            ))}
          </ul>
        </div>
      </div>
    </RevealSection>
  );
}
