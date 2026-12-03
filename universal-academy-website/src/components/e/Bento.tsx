"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { HouseBoard, ResultsHighlights, RouteFinder, SportsHub, ToConfirm, VoicesFeed } from "@/components/r2";
import { SlotStyleVisit } from "@/components/r2/SlotImage";
import { useCms } from "@/components/cms/CmsProvider";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { dayBoarding, events, school, stats, transport } from "@/content/school";
import { img } from "@/content/media";
import { IArrow, IBall, IBus, IChat, ICal, ICap, IChevL, IChevR, IPen, ISun, ITrophy, IUsers } from "./icons";
import AgeEnquire from "./AgeEnquire";
import Peek from "./Peek";
import ThisWeek from "./ThisWeek";

type TileProps = {
  id: string;
  icon: React.ReactNode;
  kicker: string;
  title?: string;
  href?: string;
  hrefLabel?: string;
  className?: string;
  bg?: React.ReactNode;
  /** The module inside has its own title: no icon/label header, just the open link. */
  bare?: boolean;
  children: React.ReactNode;
};

/** App-tile chrome: icon, kicker, optional "open" link. Press state is in CSS. */
function Tile({ id, icon, kicker, title, href, hrefLabel = "Open", className = "", bg, bare, children }: TileProps) {
  return (
    <section className={`tile tile--${id} ${className}`} data-r="tile" aria-labelledby={`t-${id}`}>
      {bg}
      {bare ? (
        <>
          <h3 className="e-sr" id={`t-${id}`}>{kicker}</h3>
          {href && (
            <Link href={href} className="tile__open tile__open--float">
              {hrefLabel} <IArrow size={16} />
            </Link>
          )}
        </>
      ) : (
      <header className="tile__head">
        <span className="tile__ico">{icon}</span>
        <div>
          <p className="e-label" id={`t-${id}`}>{kicker}</p>
          {title && <h3 className="tile__title">{title}</h3>}
        </div>
        {href && (
          <Link href={href} className="tile__open">
            {hrefLabel} <IArrow size={16} />
          </Link>
        )}
      </header>
      )}
      <div className="tile__body">{children}</div>
    </section>
  );
}

const TODAY = "2026-11-23";

function EventsRail() {
  const ref = useRef<HTMLUListElement>(null);
  const live = useCms()?.events;
  const list = live ?? events.filter((e) => e.date >= TODAY);
  const by = (dir: number) => ref.current?.scrollBy({ left: dir * (ref.current.clientWidth * 0.8), behavior: "smooth" });
  return (
    <div className="rail">
      <ul ref={ref} className="rail__track" tabIndex={0} aria-label="Upcoming events, scroll sideways">
        {list.map((e) => (
          <li key={e.date + e.title} className="ev">
            <span className="ev__date"><b>{e.day}</b>{e.month}</span>
            <span className="ev__kind">{e.kind}</span>
            <strong>{e.title}</strong>
            <span className="ev__d">{e.detail}</span>
          </li>
        ))}
      </ul>
      <div className="rail__btns">
        <button type="button" onClick={() => by(-1)} aria-label="Earlier events"><IChevL size={18} /></button>
        <button type="button" onClick={() => by(1)} aria-label="Later events"><IChevR size={18} /></button>
      </div>
    </div>
  );
}

/** The school day (Greenwood has no day boarding or hostel; the `day`/`db__` names are kept for the layout). */
function DayBoardingTile() {
  const forms = useForms();
  const [sched, setSched] = useState(false);
  return (
    <>
      <h3 className="tile__big">The school day, bell to bell.</h3>
      <p className="db__intro">{dayBoarding.intro}</p>
      <ul className="db__chips">
        {dayBoarding.features.map((f) => (
          <li key={f.title}>{f.title}</li>
        ))}
      </ul>
      <div className="db__btns">
        <button type="button" className="e-btn e-btn--soft" aria-expanded={sched} onClick={() => setSched((s) => !s)}>
          {sched ? "Hide timings" : "See school timings"}
        </button>
        <Link className="e-btn e-btn--soft" href="/e/transport">Transport &amp; safety</Link>
        <span className="e-btn e-btn--soft e-btn--off" aria-disabled="true">Rules &amp; regulations <ToConfirm status="placeholder" label="page to come" /></span>
        <button type="button" className="e-btn e-btn--orange" onClick={() => forms.open("dayboarding")}>Enquire now</button>
      </div>
      {sched && (
        <ol className="db__sched">
          {dayBoarding.schedule.map((s) => (
            <li key={s.activity}><span>{s.time}</span>{s.activity}</li>
          ))}
        </ol>
      )}
    </>
  );
}

/**
 * The app-like home. DOM order is the phone order (most wanted first); the desktop grid places the tiles by name.
 * Every r2 module is wrapped in tile chrome and skinned with --r2-* variables from e.css.
 */
export default function Bento() {
  const forms = useForms();
  const campus = img("campus-main");
  const study = img("e-day-study");
  return (
    <div className="bento" id="tiles">
      <SlotStyleVisit />
      <Tile id="adm" icon={<ICap size={22} />} kicker={`Admissions ${school.admissionsOpen}`} className="tile--photo tile--tilt" bg={<Image src={campus.src} alt="" fill sizes="(max-width: 767px) 92vw, 34vw" className="tile__bg" data-img-slot="e-adm-tile" />}>
        <div className="adm">
          <h3 className="tile__big">Admissions are open, {school.gradesShort}.</h3>
          <p>Send an enquiry or an admission form online, and the school guides you through documents, the interaction and the next steps.</p>
          <div className="adm__btns">
            <button type="button" className="e-btn e-btn--orange" onClick={() => forms.open("admission")}>Apply now</button>
            <button type="button" className="e-btn e-btn--glass" onClick={() => forms.open("visit")}>Book a visit</button>
            <Link className="e-btn e-btn--glass" href="/e/admissions">How it works</Link>
          </div>
        </div>
      </Tile>

      <Tile id="bus" bare icon={<IBus size={22} />} kicker="Transport" href="/e/transport" hrefLabel="All routes">
        <Peek height={560} label="Show the map and stops"><RouteFinder compact /></Peek>
        <ul className="businfo">
          <li><b>{transport.fee}</b><span>fees by route <ToConfirm status={transport.feeStatus} /></span></li>
          <li><b>Live GPS tracking</b><span>on all {stats.buses.value} buses</span></li>
          <li><b>Not on a route?</b><Link href="/e/transport#request">Request a stop <IArrow size={14} /></Link></li>
        </ul>
      </Tile>

      <Tile id="age" bare icon={<IUsers size={22} />} kicker="Admissions" href="/e/admissions#age" hrefLabel="Admissions">
        <AgeEnquire compact />
      </Tile>

      <Tile id="notice" icon={<ICal size={22} />} kicker="Notices and events" href="/e#news" hrefLabel="All notices" className="tile--orange">
        <EventsRail />
      </Tile>

      <Tile id="week" icon={<IPen size={22} />} kicker="This week at school" className="tile--dark">
        <ThisWeek />
      </Tile>

      <Tile id="sports" bare icon={<IBall size={22} />} kicker="Sports" href="/e/sports" hrefLabel="Sports page">
        <SportsHub compact />
        <div className="tile__sub"><Peek height={420} label="Show the house cup"><HouseBoard compact /></Peek></div>
        <Link href="/e/sports#enquire" className="e-btn e-btn--soft tile__cta">Sports enquiry <IArrow size={16} /></Link>
      </Tile>

      <Tile id="voices" bare icon={<IChat size={22} />} kicker="Student blogs and rewards" className="tile--wide">
        <Peek height={640} label="Show posts and how to get published"><VoicesFeed limit={3} /></Peek>
      </Tile>

      <Tile id="results" bare icon={<ITrophy size={22} />} kicker="Results">
        <div id="results" className="anchor" />
        <Peek height={470} label="Show all figures and toppers"><ResultsHighlights /></Peek>
      </Tile>

      <Tile id="day" icon={<ISun size={22} />} kicker={`School day · ${dayBoarding.classes}`} className="tile--photo tile--tilt" bg={<Image src={study.src} alt={study.alt} fill sizes="(max-width: 767px) 92vw, (max-width: 1360px) 65vw, 800px" className="tile__bg" data-img-slot="e-day-photo" />}>
        <DayBoardingTile />
      </Tile>

    </div>
  );
}
