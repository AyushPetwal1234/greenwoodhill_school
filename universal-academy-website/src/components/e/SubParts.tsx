import { SlotStyleVisit } from "@/components/r2/SlotImage";
import Image from "next/image";
import Link from "next/link";
import { img } from "@/content/media";
import { IArrow } from "./icons";

/** Photo hero for the inner pages. */
export function SubHero({ image, kicker, title, lede, crumb, slot, children }: { image: string; kicker: string; title: string; lede: string; crumb: string; slot: string; children?: React.ReactNode }) {
  const illustration = slot === "e-transport-hero"
    ? { src: "/media/slots/e-transport-hero.webp", alt: "Illustrated yellow bus on a green hillside road", generated: true }
    : undefined;
  const m = illustration ?? img(image);
  const sizes = illustration
    ? "(max-width: 767px) 1560px, 100vw"
    : slot === "e-sports-hero" ? "(max-width: 767px) 780px, 100vw" : "100vw";
  return (
    <section className="sub-hero" aria-labelledby="sub-h">
      <SlotStyleVisit />
      <Image src={m.src} alt={illustration?.alt ?? ""} fill preload={!!illustration} priority={!illustration} sizes={sizes} className="sub-hero__img" data-img-slot={slot} data-generated={illustration?.generated} />
      {illustration && <span className="e-transport-caption">Illustration</span>}
      <div className="e-wrap sub-hero__in">
        <p className="crumbs"><Link href="/e">Home</Link> / {crumb}</p>
        <p className="e-eyebrow">{kicker}</p>
        <h1 id="sub-h">{title}</h1>
        <p className="sub-hero__lede">{lede}</p>
        {children && <div className="sub-hero__acts">{children}</div>}
      </div>
    </section>
  );
}

export function Band({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="e-wrap">
      <div className="cta-band" data-r>
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <div className="cta-band__acts">{children}</div>
      </div>
    </section>
  );
}

export const More = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="e-btn e-btn--soft">{children} <IArrow size={16} /></Link>
);
