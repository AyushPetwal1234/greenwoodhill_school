import Image from "next/image";
import Link from "next/link";
import { AskUA, DefenceFamilies, ToConfirm } from "@/components/r2";
import { img } from "@/content/media";
import { achievements, downloads, leaders, news, rewards, school, stages, welcome } from "@/content/school";
import { alumniHref } from "@/lib/concept";
import Kpis from "./Kpis";
import GalleryRows from "./GalleryRows";
import { IArrow, IArrowUp, IBell, ICap, IDoc, IFacebook, IInstagram, ILinkedin, IShield, ITrophy, IWallet, IYoutube } from "./icons";
import { QUICK } from "./nav";
import OpenForm from "./OpenForm";
import Peek from "./Peek";

const QI = { trophy: ITrophy, cap: ICap, wallet: IWallet, bell: IBell, doc: IDoc, shield: IShield } as const;

export function SectionHead({ kicker, title, lede, id }: { kicker: string; title: React.ReactNode; lede?: string; id?: string }) {
  return (
    <header className="e-sh" data-r>
      <p className="e-eyebrow">{kicker}</p>
      <h2 id={id} className="e-h2">{title}</h2>
      {lede && <p className="e-lede">{lede}</p>}
    </header>
  );
}

/** The six things people come for, one tap each, straight under the hero. */
export function QuickAccess() {
  return (
    <section className="qa-band" aria-label="Quick access">
      <div className="e-wrap">
        <p className="qa-band__t">Quick access</p>
        <ul className="qa__grid">
          {QUICK.map((q) => {
            const Ico = QI[q.icon];
            return (
              <li key={q.label} data-r>
                <Link href={q.href} className="qa__item">
                  <span className="qa__ico"><Ico size={26} /></span>
                  <span className="qa__t"><b>{q.label}</b><small>{q.sub}</small></span>
                  <IArrow size={18} className="qa__go" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Welcome() {
  const p = leaders.find((l) => l.id === "principal")!;
  const m = img(p.image!);
  return (
    <section id="welcome" className="e-wrap welcome" aria-labelledby="welcome-h">
      <figure className="welcome__fig" data-r>
        <Image src={m.src} alt={`${p.name}, Principal`} width={m.width} height={m.height} sizes="(max-width: 767px) 44vw, 320px" data-img-slot="e-welcome-portrait" />
        <figcaption>
          <b>{p.name}</b>
          <span>{p.role}</span>
          <ToConfirm status={p.status} label="portrait to confirm" />
        </figcaption>
      </figure>
      <div className="welcome__text">
        <SectionHead kicker={welcome.heading} title="A note from our Principal" id="welcome-h" />
        <p data-r className="welcome__first">{welcome.note[0]}</p>
        <details className="welcome__more" data-r>
          <summary>Read more</summary>
          {welcome.note.slice(1).map((t, i) => (
            <p key={i}>{t}</p>
          ))}
        </details>
        <div className="welcome__rest">
          {welcome.note.slice(1).map((t, i) => (
            <p key={i} data-r>{t}</p>
          ))}
        </div>
        <p className="welcome__sign" data-r>{welcome.signoff}</p>
        <div className="welcome__acts" data-r>
          <OpenForm kind="visit" className="e-btn--green">Come and see the campus</OpenForm>
        </div>
      </div>
    </section>
  );
}

export function Academics() {
  return (
    <section id="academics" className="e-wrap" aria-labelledby="acad-h">
      <SectionHead kicker={`Academics · ${school.board} (${school.boardExams})`} title="Four stages, one campus" id="acad-h" lede={`${school.grades} under one roof, so children grow up with teachers who know the whole journey.`} />
      <ul className="stages">
        {stages.map((s, n) => {
          const m = img(s.image);
          return (
            <li key={s.id} className="stage" data-r>
              <Image src={m.src} alt={m.alt} fill sizes="(max-width: 767px) 80vw, (max-width: 1279px) 46vw, 25vw" />
              <div className="stage__t">
                <span>{String(n + 1).padStart(2, "0")}</span>
                <b>{s.name}</b>
                <small>{s.grades}</small>
                <em>{s.title}</em>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function WhyUs() {
  return (
    <section className="band band--paper why" aria-labelledby="why-h">
      <div className="e-wrap">
        <SectionHead kicker="Why families choose us" title="The numbers, plainly" id="why-h" lede="Figures from the school's own website. Anything it has not published is marked." />
        <Kpis />
      </div>
    </section>
  );
}

export function Achievements() {
  return (
    <section id="achievements" className="e-wrap" aria-labelledby="ach-h">
      <SectionHead kicker="Achievements and recognition" title="What the school has earned" id="ach-h" />
      <ul className="ach">
        {achievements.map((a, n) => {
          const m = a.image ? img(a.image) : null;
          return (
            <li key={a.title} className={`ach__c${n === 0 ? " ach__c--lead" : ""}${m ? "" : " ach__c--text"}`} data-r data-img-slot={m ? undefined : "e-ach-text"}>
              {m && <Image src={m.src} alt={m.alt} fill sizes={n === 0 ? "(max-width: 767px) 92vw, 50vw" : "(max-width: 767px) 92vw, 25vw"} />}
              <div className="ach__t">
                <span className="ach__cat">{a.category} · {a.year}</span>
                <b>{a.title}</b>
                <p>{a.body}</p>
                <ToConfirm status={a.status} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Rewards() {
  return (
    <section id="rewards" className="e-wrap" aria-labelledby="rew-h">
      <SectionHead kicker="Rewards and recognitions" title="Honours, on the record" id="rew-h" lede="Institutional and individual recognition, with who gave it and who received it." />
      <ul className="rew rew--row">
        {rewards.map((r) => {
          const m = r.image ? img(r.image) : null;
          return (
            <li key={r.title} className="rew__c" data-r>
              {!m && <span className="rew__img rew__img--empty" data-img-slot="e-rew-empty" aria-hidden />}
              {m && (
                <span className="rew__img">
                  <Image src={m.src} alt={m.alt} fill sizes="120px" />
                </span>
              )}
              <span>
                <b>{r.title}</b>
                <small>{r.by}</small>
                <small>{r.to}</small>
                <ToConfirm status={r.status} />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Defence() {
  const m = img("campus-grounds");
  return (
    <section id="service" className="e-wrap" aria-label="Service families">
      <div className="def">
        <div className="def__stick" data-r>
          <div className="def__photo">
            <Image src={m.src} alt={m.alt} fill sizes="(max-width: 767px) 92vw, 40vw" data-img-slot="e-def-photo" />
          </div>
        </div>
        <div className="def__box" data-r>
          <Peek height={520} label="Show the steps and form"><DefenceFamilies compact /></Peek>
        </div>
      </div>
    </section>
  );
}

export function GallerySection() {
  return (
    <section id="gallery" className="gal-sec" aria-labelledby="gal-h">
      <div className="e-wrap">
        <SectionHead kicker="Glimpse of the gallery" title="Life on campus" id="gal-h" lede="Real photos from the school's own events and film. They glide on their own; hover to pause, drag to scrub, tap to open." />
      </div>
      <GalleryRows />
    </section>
  );
}

const NEWS_LINK: Record<string, string> = {
  Admissions: "/e/admissions",
  Academics: "/e/disclosure#downloads",
  Exams: downloads.dateSheets[0].href,
  Fees: "/e/disclosure#fees",
};

type NewsItem = { id?: string; title: string; body: string; tag: string; date: string; href?: string | null };

/** `items` come from the CMS (see NoticesLive); without them the static notices are shown. */
export function NewsSection({ items }: { items?: NewsItem[] }) {
  return (
    <section id="news" className="e-wrap" aria-labelledby="news-h">
      <SectionHead kicker="News and announcements" title="Notices and circulars" id="news-h" />
      <ul className="news">
        {((items ?? news) as NewsItem[]).map((n) => {
          const href = n.href ? n.href : /book list|NCERT/i.test(n.title) ? downloads.ncert.href : (NEWS_LINK[n.tag] ?? "/e");
          return (
            <li key={n.id ?? n.title} data-r>
              <a href={href} className="news__i">
                <span className="news__tag">{n.tag}</span>
                <span className="news__t"><b>{n.title}</b><small>{n.body}</small></span>
                <span className="news__d">{n.date}</span>
                <IArrow size={18} />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const SI = { Facebook: IFacebook, Instagram: IInstagram, YouTube: IYoutube, LinkedIn: ILinkedin } as const;

const SOC_PHOTO: Record<string, string> = { Facebook: "campus-main", Instagram: "stage-pink", YouTube: "film-football", LinkedIn: "award-conclave" };

export function Follow() {
  return (
    <section className="band band--green follow" aria-labelledby="fol-h">
      <div className="e-wrap">
        <div className="follow__in" data-r>
          <div className="follow__head">
            <div>
              <p className="e-eyebrow">Stay connected</p>
              <h2 className="e-h2" id="fol-h">Follow {school.short}</h2>
            </div>
            <p className="follow__alumni">Alumni? <a href={alumniHref("e", "/alumni")}>Join the alumni network</a></p>
          </div>
          <ul className="soc">
            {school.social.map((s, i) => {
              const Ico = SI[s.name as keyof typeof SI];
              const m = img(SOC_PHOTO[s.name] ?? "campus-main");
              const inner = (
                <>
                  <Image src={m.src} alt="" fill sizes="(max-width: 767px) 46vw, 24vw" />
                  <span className="soc__ico"><Ico size={24} /></span>
                  <span className="soc__t">
                    <b>{s.name}</b>
                    <small>{s.href ? s.handle : "link to come"}</small>
                  </span>
                  {s.href && <IArrowUp size={18} className="soc__go" />}
                </>
              );
              return (
                <li key={s.name} className={`soc__i soc__i--${i % 4}`}>
                  {s.href ? (
                    <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.name} ${s.handle}`}>{inner}</a>
                  ) : (
                    <span className="is-off">{inner}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** A very short band: one search bar, answers appear under it. */
export function AskBand() {
  return (
    <section id="ask" className="ask-band" aria-label={`Ask ${school.short}`}>
      <div className="e-wrap" data-r>
        <AskUA variant="bar" />
      </div>
    </section>
  );
}
