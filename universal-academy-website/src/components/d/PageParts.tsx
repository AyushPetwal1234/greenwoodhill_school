import { SlotStyleVisit } from "@/components/r2/SlotImage";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";
import { img } from "@/content/media";
import Placeholder from "@/components/shared/Placeholder";
import { school, type Status } from "@/content/school";
import { ToConfirm } from "@/components/r2";
import Reveal from "./Reveal";
import Icon from "./icons";

/** Hero for the inner pages: breadcrumb, serif title, one promise, actions, and a photo stack. */
export function PageHero({
  tone = "paper",
  crumb,
  kicker,
  title,
  lead,
  photos,
  children,
}: {
  tone?: "paper" | "orange" | "green" | "sand";
  crumb: string;
  kicker: string;
  title: ReactNode;
  lead: ReactNode;
  photos: string[];
  children?: ReactNode;
}) {
  const slot = `d-phero-${crumb.toLowerCase().replace(/\W+/g, "-")}`;
  const illustration = slot === "d-phero-transport"
    ? { src: "/media/slots/d-phero-transport.webp", alt: "Illustrated yellow bus on a green hillside road", generated: true }
    : undefined;
  const [a, b, c] = illustration ? [] : photos.map(img);
  const sportsHero = slot === "d-phero-sports";
  return (
    <section className={clsx("d-phero", `d-phero--${tone}`)}>
      <SlotStyleVisit />
      <div className="d-wrap d-phero__grid">
        <div className="d-phero__copy">
          <nav className="d-crumb" aria-label="Breadcrumb">
            <Link href="/d">Home</Link>
            <span aria-hidden>/</span>
            <span aria-current="page">{crumb}</span>
          </nav>
          <p className="d-kicker">{kicker}</p>
          <h1 className="d-h1">{title}</h1>
          <p className="d-lead">{lead}</p>
          {children && <div className="d-ctas">{children}</div>}
        </div>
        <div className="d-phero__photos" aria-hidden={illustration ? undefined : true} data-img-slot={slot} data-generated={illustration?.generated}>
          {illustration ? (
            <div className="d-pp d-pp--a d-pp--illustration">
              <Image src={illustration.src} alt={illustration.alt} fill preload sizes="(max-width: 639px) 375px, (max-width: 899px) 520px, 640px" />
              <span className="d-transport-caption">Illustration</span>
            </div>
          ) : (
            <>
              <div className="d-pp d-pp--a"><Image src={a.src} alt="" fill priority sizes={sportsHero ? "(max-width: 639px) 375px, (max-width: 899px) 520px, 640px" : "(max-width: 899px) 60vw, 420px"} /></div>
              {b && <div className="d-pp d-pp--b"><Image src={b.src} alt="" fill sizes="(max-width: 899px) 40vw, 260px" /></div>}
              {c && <div className="d-pp d-pp--c"><Image src={c.src} alt="" fill sizes="(max-width: 899px) 36vw, 220px" /></div>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function Check({ children, status }: { children: ReactNode; status?: Status }) {
  return (
    <li className="d-check">
      <span aria-hidden><Icon name="check" size={16} /></span>
      <div>
        {children} {status && status !== "real" && <Placeholder status={status} className="d-tag" />}
      </div>
    </li>
  );
}

/** Lead-in line plus a body, used for the "how it works" strips. */
export function Steps3({ items }: { items: { t: string; s: string }[] }) {
  return (
    <ol className="d-steps3">
      {items.map((x, i) => (
        <Reveal as="li" key={x.t} delay={i * 80}>
          <span>{i + 1}</span>
          <b>{x.t}</b>
          <p>{x.s}</p>
        </Reveal>
      ))}
    </ol>
  );
}

/** Four contact cards and an optional "what to tell us" checklist. Fills the column beside a tall form. */
export function ContactPanel({ what, whatTitle = "What to tell us" }: { what?: string[]; whatTitle?: string }) {
  const tel = (p: string) => `tel:+${p.replace(/\D/g, "")}`;
  return (
    <div className="d-cpanel">
      <ul className="d-cpanel__cards">
        <li><Icon name="phone" size={20} /><small>Call</small><a href={tel(school.phones[0])}>{school.phones[0]}</a></li>
        <li><Icon name="chat" size={20} /><small>Visit</small><span>{school.address.line2}</span></li>
        <li><Icon name="mail" size={20} /><small>Email</small><a href={`mailto:${school.email}`}>{school.email}</a></li>
        <li><Icon name="clock" size={20} /><small>Office hours</small><span>{school.officeHours.value} <ToConfirm status={school.officeHours.status} className="d-tag" /></span></li>
      </ul>
      {what && (
        <div className="d-cpanel__what">
          <h3>{whatTitle}</h3>
          <ul>{what.map((w) => <li key={w}><span aria-hidden><Icon name="check" size={14} /></span>{w}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
