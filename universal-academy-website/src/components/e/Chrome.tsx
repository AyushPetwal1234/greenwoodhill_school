import Image from "next/image";
import Link from "next/link";
import { CredentialStrip, MobileDock, ToConfirm } from "@/components/r2";
import { brandV2 } from "@/content/brand";
import { downloads, school } from "@/content/school";
import { alumniHref } from "@/lib/concept";
import FooterMap from "./FooterMap";
import Header from "./Header";
import { IClock, IMail, IPhone, IPin, IWhats, IFacebook, IInstagram, IYoutube, ILinkedin } from "./icons";

const digits = school.phones[0].replace(/\D/g, "");
export const MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(school.address.mapsQuery)}`;

/** Utility strip above the header: phone, address, office hours on the left, CISCE credentials on the right. */
export function TopBar() {
  return (
    <div className="e-top">
      <div className="e-top__in">
        <ul className="e-top__contact">
          <li>
            <a href={`tel:+${digits}`}>
              <IPhone size={15} /> {school.phones[0]}
            </a>
          </li>
          <li className="e-top__addr">
            <a href={MAPS} target="_blank" rel="noopener noreferrer">
              <IPin size={15} /> Mothrowala, Dehradun
            </a>
          </li>
          <li className="e-top__time">
            <IClock size={15} /> Office {school.officeHours.value} <ToConfirm status={school.officeHours.status} label="to confirm" />
          </li>
        </ul>
        <div className="e-top__creds" aria-label="School credentials">
          <CredentialStrip variant="bar" />
        </div>
      </div>
    </div>
  );
}

export function Logo({ light, className }: { light?: boolean; className?: string }) {
  const s = brandV2.size.horizontal;
  return (
    <Image src={light ? brandV2.logo.horizontalLight : brandV2.logo.horizontal} alt={school.fullName} width={s.width} height={s.height} unoptimized priority className={className} />
  );
}

const SOCIAL_ICON = { Facebook: IFacebook, Instagram: IInstagram, YouTube: IYoutube, LinkedIn: ILinkedin } as const;

const DIRECTIONS = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(school.address.mapsQuery)}`;

export function Footer() {
  return (
    <footer className="e-footer" id="footer">
      <div className="e-footer__cta">
        <div className="e-wrap e-footer__cta-in">
          <div>
            <p className="e-eyebrow">Admissions {school.admissionsOpen}</p>
            <h2>Come and see the school for yourself.</h2>
          </div>
          <div className="e-footer__cta-btns">
            <Link href="/e/admissions#visit" className="e-btn e-btn--orange">Book a visit</Link>
            <Link href="/e/admissions#enquire" className="e-btn e-btn--glass">Apply</Link>
            <a href={`tel:+${digits}`} className="e-btn e-btn--glass"><IPhone size={18} /> Call</a>
            <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className="e-btn e-btn--glass"><IWhats size={18} /> WhatsApp</a>
          </div>
        </div>
      </div>

      <div className="e-wrap e-footer__grid">
        <div className="e-footer__brand">
          <Link href="/e" aria-label={`${school.fullName}, home`}>
            <Image src={brandV2.logo.horizontalTagline} alt={`${school.fullName}. ${school.tagline}.`} width={brandV2.size.horizontalTagline.width} height={brandV2.size.horizontalTagline.height} unoptimized className="e-footer__logo" />
          </Link>
          <address>
            <p><IPin size={16} /> <span>{school.address.line1}, {school.address.line2}</span></p>
            <p><IPhone size={16} /> <span>{school.phones.map((p, i) => (<span key={p}>{i ? " · " : ""}<a href={`tel:${p.replace(/\s/g, "")}`}>{p}</a></span>))}</span></p>
            <p><IMail size={16} /> <span><a href={`mailto:${school.email}`}>{school.email}</a></span></p>
          </address>
        </div>

        <nav aria-label="Explore">
          <h2>Explore</h2>
          <ul>
            <li><Link href="/e#welcome">About the school</Link></li>
            <li><Link href="/e#academics">Academics</Link></li>
            <li><Link href="/e/sports">Sports</Link></li>
            <li><Link href="/e/transport">Transport</Link></li>
            <li><Link href="/e#results">Results</Link></li>
            <li><a href={alumniHref("e", "/alumni")}>Alumni</a></li>
          </ul>
        </nav>

        <nav aria-label="Admissions and parents">
          <h2>Admissions &amp; parents</h2>
          <ul>
            <li><Link href="/e/admissions">How to apply</Link></li>
            <li><Link href="/e/admissions#age">Which class?</Link></li>
            <li><Link href="/e/admissions#faq">Parent FAQs</Link></li>
            <li><Link href="/e/admissions#visit">Book a visit</Link></li>
            <li><Link href="/e/admissions#service">Service families</Link></li>
            <li><Link href="/e#news">Notices &amp; circulars</Link></li>
          </ul>
        </nav>

        <nav aria-label="Documents and disclosure">
          <h2>Documents &amp; disclosure</h2>
          <ul>
            <li><Link href="/e/disclosure">Mandatory Public Disclosure</Link></li>
            <li><Link href="/e/disclosure#fees">Fee structure</Link></li>
            <li><Link href="/e/disclosure#tc">Transfer Certificate (TC)</Link></li>
            <li><Link href="/e/disclosure#downloads">Syllabus &amp; downloads</Link></li>
            <li><a href={downloads.ncert.href}>Book list (ICSE / ISC)</a> <ToConfirm status={downloads.status} label="to come" /></li>
          </ul>
        </nav>

        <div className="e-footer__map">
          <h2>Find us</h2>
          <FooterMap />
          <div className="e-footer__map-btns">
            <a className="e-btn e-btn--soft" href={MAPS} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
            <a className="e-btn e-btn--green" href={DIRECTIONS} target="_blank" rel="noopener noreferrer">Get directions</a>
          </div>
        </div>
      </div>

      <div className="e-wrap e-footer__base">
        <ul className="e-social" aria-label="Follow us">
          {school.social.map((s) => {
            const Ico = SOCIAL_ICON[s.name as keyof typeof SOCIAL_ICON];
            return (
              <li key={s.name}>
                {s.href ? (
                  <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name}>
                    <Ico size={20} />
                  </a>
                ) : (
                  <span aria-label={`${s.name} (link to come)`} title="Link to come from the school">
                    <Ico size={20} />
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <p>© {new Date().getFullYear()} {school.fullName}</p>
        <p className="e-footer__legal">
          <span>Privacy policy <ToConfirm status="placeholder" label="page to come" /></span>
          <span>Terms &amp; conditions <ToConfirm status="placeholder" label="page to come" /></span>
          <span className="e-demo">Demo · sample data</span>
        </p>
      </div>
    </footer>
  );
}

/** Same chrome on every page of the concept. */
export default function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="e-skip" href="#main">Skip to content</a>
      <TopBar />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <MobileDock concept="e" />
    </>
  );
}
