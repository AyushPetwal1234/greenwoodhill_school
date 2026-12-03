import Link from "next/link";
import Image from "next/image";
import Placeholder from "@/components/shared/Placeholder";
import { FormButton } from "@/components/shared/forms/FormsProvider";
import { footer, school, staffLogin, studentLogin, thisWeek } from "@/content/school";
import { brand, img } from "@/content/media";
import { RevealSection } from "./Reveal";
import Newsletter from "./Newsletter";
import { Btn } from "./Magnetic";
import { IArrowUR, IFacebook, IInstagram, ILinkedIn, IMail, IPhone, IPin, IYouTube } from "./icons";
import { alumniHref } from "@/lib/concept";

const SOCIAL_ICON = { Facebook: IFacebook, Instagram: IInstagram, YouTube: IYouTube, LinkedIn: ILinkedIn } as const;
/** Channels the school has not published a link for yet. */
const SOCIAL_SOON = school.social.filter((s) => !s.href).map((s) => s.name);

function Group({ title, items }: { title: string; items: React.ReactNode[] }) {
  return (
    <div>
      <h3 className="b-mono text-[12px] uppercase tracking-[0.14em] text-[var(--sage)]">{title}</h3>
      <ul className="mt-3 space-y-0.5">
        {items.map((i, k) => (
          <li key={k}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
const link = (t: string) => (
  <a key={t} href="#footer" className="ft-link text-[15px]">
    {t}
  </a>
);

/** Stylised strip map of the neighbourhood: not to scale, just enough to say "we're here". */
function MiniMap() {
  const dir = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(school.address.mapsQuery)}`;
  return (
    <a href={dir} target="_blank" rel="noopener noreferrer" className="map-card group" data-cursor="Go" aria-label={`Get directions to ${school.name} on Google Maps (opens in a new tab)`}>
      <svg viewBox="0 0 1000 240" className="absolute inset-0 size-full" aria-hidden preserveAspectRatio="xMidYMid slice">
        <path d="M-10 60 C160 20 300 90 480 50 S820 0 1010 40 V-10 H-10Z" fill="#2a6b48" opacity=".4" />
        <path d="M-10 250 C140 190 300 220 470 196 S800 170 1010 205 V250Z" fill="#2a6b48" opacity=".3" />
        <g fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="2">
          <path d="M-10 170 C200 160 380 186 560 160 S860 130 1010 140" />
          <path d="M150 -10 C170 60 160 150 210 250" />
          <path d="M760 -10 C740 70 770 150 740 250" />
          <path d="M380 40 L640 210" />
          <path d="M880 -10 L960 250" />
        </g>
        <path d="M-10 118 C200 112 360 132 540 112 S860 88 1010 96" fill="none" stroke="#F2C14E" strokeWidth="5" strokeLinecap="round" opacity=".85" />
        <text x="40" y="104" fill="#F2C14E" fontFamily="var(--font-plex-mono)" fontSize="13" letterSpacing="3">MOTHROWALA ROAD</text>
        <text x="800" y="226" fill="rgba(255,255,255,.5)" fontFamily="var(--font-plex-mono)" fontSize="13" letterSpacing="3">MOTHROWALA</text>
        <g transform="translate(560 112)">
          <circle r="18" fill="#EF6136" className="map-pulse" />
          <circle r="18" fill="#EF6136" className="map-pulse" style={{ animationDelay: "1.1s" }} />
          <path d="M0 4 C-10 -8 -12 -14 -12 -20 a12 12 0 0 1 24 0 c0 6 -2 12 -12 24Z" fill="#EF6136" stroke="#fff" strokeWidth="2.5" transform="translate(0 -4)" />
          <circle cy="-24" r="4.5" fill="#fff" />
        </g>
        <text x="584" y="92" fill="#fff" fontFamily="var(--font-instrument)" fontWeight="600" fontSize="20">{school.name}</text>
      </svg>
      <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-medium text-[var(--green-d)] transition-transform group-hover:-translate-y-0.5">
        Get directions <IArrowUR size={16} />
      </span>
    </a>
  );
}

export default function Footer() {
  const still = img("film-campus-2");
  return (
    <>
      <RevealSection id="visit" className="b-section b-section--panel" aria-labelledby="b-ft-title">
        <div className="b-panel b-grain g-sun py-[clamp(40px,5vw,96px)]" style={{ "--notch": "#f5eee2" } as React.CSSProperties}>
          <div className="b-mesh" data-drift aria-hidden style={{ "--m1": "rgba(255,255,255,.7)", "--m2": "rgba(223,233,226,.6)" } as React.CSSProperties} />
          <div className="b-wrap">
            <div className="ticket" data-reveal="up">
              <div className="relative min-h-[260px] overflow-hidden md:min-h-[clamp(320px,24vw,480px)]">
                <Image src={still.src} alt={still.alt} fill sizes="(min-width: 768px) 55vw, 100vw" className="object-cover" />
                <div className="absolute inset-0 bg-[linear-gradient(200deg,transparent_30%,rgba(12,28,20,.85))]" />
                <div className="absolute inset-x-0 bottom-0 p-[clamp(20px,3vw,48px)] text-[var(--chalk)]">
                  <p className="b-mono text-[12px] uppercase tracking-[0.14em] opacity-85">Admissions open · {school.admissionsOpen}</p>
                  <h2 id="b-ft-title" className="b-display mt-3 max-w-[14ch] text-[clamp(30px,3.6vw,64px)] leading-[1.02]">
                    Come see a week for yourself.
                  </h2>
                </div>
              </div>
              <div className="ticket-stub flex flex-col justify-between gap-6">
                <div>
                  <p className="b-mono text-[12px] uppercase tracking-[0.18em] text-[var(--green)]">Admit one family</p>
                  <p className="b-display mt-3 text-[clamp(22px,1.9vw,36px)] leading-[1.15]">A campus visit, on a day that suits you.</p>
                  <p className="mt-2 text-[15px] text-[var(--muted)]">Meet teachers, see the labs and the field, ask anything.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Btn form="visit" variant="orange">
                    Book a visit <IArrowUR size={18} />
                  </Btn>
                  <Btn form="admission">Apply for {school.admissionsOpen}</Btn>
                </div>
                <div className="flex items-end justify-between gap-4 border-t border-dashed border-[var(--ink)]/20 pt-4">
                  <a href={`tel:${school.phones[0].replace(/\s/g, "")}`} className="b-mono text-[13px] tracking-[0.06em] underline-offset-4 hover:underline">
                    {school.phones[0]}
                  </a>
                  <span className="b-mono text-right text-[11px] uppercase leading-tight tracking-[0.12em] opacity-60">
                    Wk {thisWeek.week}
                    <br />
                    Est. {school.founded.year}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      <footer id="footer" className="b-panel b-grain g-ink mb-3">
        <div className="b-wrap pt-[clamp(48px,5vw,110px)]">
          <div className="flex flex-wrap items-center justify-between gap-6 border-b border-white/10 pb-8">
            <span className="rounded-2xl bg-[var(--chalk)] px-4 py-2">
              <Image src={brand.lockup.src} width={brand.lockup.width} height={brand.lockup.height} alt={school.fullName} className="h-10 w-auto" sizes="180px" />
            </span>
            <div className="flex items-center gap-4">
              <span className="b-mono hidden text-[12px] uppercase tracking-[0.14em] opacity-70 sm:inline">Follow the series</span>
              <ul className="ft-social flex gap-2">
                {school.social.map((s) => {
                  const Icon = SOCIAL_ICON[s.name as keyof typeof SOCIAL_ICON] ?? IArrowUR;
                  return (
                    <li key={s.name}>
                      {s.href ? (
                        <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.name} (opens in a new tab)`}>
                          <Icon size={20} />
                        </a>
                      ) : (
                        <span title={`${s.name} page to come from the school`} aria-label={`${s.name}, link to come`} className="opacity-60">
                          <Icon size={20} />
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {SOCIAL_SOON.length > 0 && <Placeholder status="placeholder" label={`${SOCIAL_SOON.join(" & ")} soon`} className="hidden md:inline-flex" />}
            </div>
          </div>

          <div className="pt-8">
            <Newsletter />
          </div>

          <div className="grid gap-10 py-10 lg:grid-cols-12 lg:gap-12">
            <div className="ft-groups grid gap-8 lg:col-span-7">
              <Group title="Useful links & downloads" items={footer.useful.map(link)} />
              <Group
                title="Quick access"
                items={[
                  <Link key="login" href="/b/student" className="ft-link text-[15px] font-medium text-white">
                    {studentLogin.label}
                  </Link>,
                  <Link key="staff" href="/b/teacher" className="ft-link text-[15px] font-medium text-white">
                    {staffLogin.label}
                  </Link>,
                  ...footer.quick.map((q) =>
                    q === "Careers" ? (
                      <FormButton key={q} kind="career" className="ft-btn text-[15px]">
                        Careers · current openings
                      </FormButton>
                    ) : (
                      link(q)
                    ),
                  ),
                  <Link key="alumni" href={alumniHref("b", "/alumni/login?join=1")} className="ft-btn text-[15px]">
                    Alumni registration
                  </Link>,
                ]}
              />
              <Group
                title="Important information"
                items={footer.important.map((t) => (t.startsWith("©") ? <span key={t} className="inline-flex min-h-[36px] items-center text-[15px] opacity-60">{t}</span> : link(t)))}
              />
            </div>
            <div className="lg:col-span-5">
              <h3 className="b-mono text-[12px] uppercase tracking-[0.14em] text-[var(--sage)]">Get in touch</h3>
              <address className="mt-3 grid gap-x-6 gap-y-3 text-[15px] not-italic sm:grid-cols-2">
                <p className="flex gap-3 sm:col-span-2">
                  <IPin size={18} className="mt-0.5 flex-none text-[var(--sage)]" />
                  <span>
                    {school.address.line1}, {school.address.line2}
                  </span>
                </p>
                <p className="flex gap-3 sm:col-span-2">
                  <IMail size={18} className="mt-1.5 flex-none text-[var(--sage)]" />
                  <a href={`mailto:${school.email}`} className="ft-link min-h-[30px]">
                    {school.email}
                  </a>
                </p>
                <p className="flex gap-3">
                  <IPhone size={18} className="mt-1.5 flex-none text-[var(--sage)]" />
                  <span className="flex flex-col">
                    {school.phones.map((p) => (
                      <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="ft-link min-h-[30px]">
                        {p}
                      </a>
                    ))}
                  </span>
                </p>
                <div className="ft-ctas">
                  <FormButton kind="contact" className="b-btn b-btn--orange b-btn--sm">
                    <span className="b-btn-in">Send an enquiry</span>
                  </FormButton>
                  <FormButton kind="contact" className="b-btn b-btn--ink b-btn--sm">
                    <span className="b-btn-in">Contact us</span>
                  </FormButton>
                </div>
              </address>
            </div>
          </div>

          <div className="pb-10">
            <MiniMap />
          </div>

          <div className="overflow-hidden border-t border-white/10 pt-6">
            <p className="b-display ft-sign" aria-label="Learn. Play. Shine.">
              Learn. Play. <span className="text-[var(--sun)]">Shine.</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-24 pt-5 sm:pb-8">
            <p className="b-mono inline-flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em]">
              <span className="opacity-60">{school.board} · ICSE · ISC</span>
              <Placeholder status="to-confirm" label="School code to confirm" />
            </p>
            <p className="b-mono text-[11px] uppercase tracking-[0.12em] opacity-60">{school.tagline}</p>
          </div>
        </div>
      </footer>
    </>
  );
}
