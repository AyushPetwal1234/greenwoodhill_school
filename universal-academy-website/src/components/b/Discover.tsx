import Image from "next/image";
import Placeholder from "@/components/shared/Placeholder";
import { leaders, leadershipTeam, school, welcome } from "@/content/school";
import { img } from "@/content/media";
import { RevealSection } from "./Reveal";
import DeskCards from "./DeskCards";

export default function Discover() {
  const principal = leaders.find((l) => l.id === welcome.from) ?? leaders[0];
  /** The next two leaders after the Principal get a "From the … desk" card. */
  const desks = leaders.filter((l) => l.id !== principal.id).slice(0, 2);
  const p = img(principal.image);

  return (
    <RevealSection id="about" className="b-section" aria-labelledby="b-discover-title">
      <div className="b-wrap grid items-center gap-x-16 gap-y-14 lg:grid-cols-12">
        <div className="relative mx-auto w-full max-w-[520px] lg:col-span-5" data-reveal="pop">
          <div className="b-portrait">
            <div className="relative aspect-square overflow-hidden rounded-[26px]">
              <Image src={p.src} alt={p.alt} fill sizes="(min-width: 1024px) 480px, 90vw" className="object-cover" />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 px-2 pb-1">
              <div>
                <p className="b-display text-[24px] leading-tight">{principal.name}</p>
                <p className="b-mono mt-1 text-[12px] uppercase tracking-[0.12em] opacity-70">{principal.role}</p>
              </div>
              <Placeholder status={principal.status} />
            </div>
          </div>
          <span
            className="b-display absolute -right-2 -top-4 rounded-full bg-white px-4 py-2 text-[17px] text-[var(--green-d)] shadow-[0_12px_30px_-14px_rgba(19,38,29,.4)] md:-right-5"
            aria-hidden
          >
            Namaste!
          </span>
          <span
            className="b-mono absolute -bottom-4 -left-2 rounded-full bg-[var(--sage)] px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-[var(--green-d)] md:-left-5"
            aria-hidden
          >
            Since {school.founded.month} {school.founded.year}
          </span>
        </div>

        <div className="lg:col-span-7">
          <p className="b-eyebrow" data-reveal="up">
            A note from the Principal
          </p>
          <h2 id="b-discover-title" className="b-h2 mt-5" data-split>
            {welcome.heading}
          </h2>
          <div className="mt-8 max-w-[60ch] space-y-5">
            <p className="font-[family-name:var(--font-instrument)] text-[clamp(20px,1.7vw,28px)] font-medium leading-[1.3] tracking-[-0.01em]" data-reveal="up">
              {welcome.note[0]}
            </p>
            {welcome.note.slice(1).map((n) => (
              <p key={n.slice(0, 20)} className="b-lead opacity-85" data-reveal="up">
                {n}
              </p>
            ))}
            <p className="b-mono pt-2 text-[13px] uppercase leading-relaxed tracking-[0.12em] text-[var(--green)]" data-reveal="up">
              — {welcome.signoff}
            </p>
          </div>

          <DeskCards desks={desks} />

          {leadershipTeam.length > 0 && (
            <div className="mt-4" data-reveal="up">
              <p className="b-mono mb-2 text-[11px] uppercase tracking-[0.14em] text-[var(--green-d)]">Leadership team</p>
              <ul className="grid gap-3">
                {leadershipTeam.map((p) => (
                  <li key={p.id} className="lt-card">
                    <span className="lt-mono" role="img" aria-label={`${p.name}, portrait to come`}>
                      {p.initials}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="b-display block text-[18px] leading-tight">{p.name}</span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-[14px] text-[var(--muted)]">{p.role}</span>
                        <Placeholder status={p.status} label="Portrait to confirm" />
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </RevealSection>
  );
}
