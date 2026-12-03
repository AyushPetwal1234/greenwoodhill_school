import Link from "next/link";
import Placeholder from "@/components/shared/Placeholder";
import { testimonials, type Status } from "@/content/school";
import { alumniHref } from "@/lib/concept";
import { RevealSection } from "./Reveal";
import { IQuote } from "./icons";

const COLORS = ["var(--sand)", "var(--mist)", "var(--sage)"];
const OFFSETS = ["", "", ""];
/** Testimonials that are stand-ins (not yet from real parents) carry a status and show a badge. */
const statusOf = (t: object) => (t as { status?: Status }).status;

export default function Humans() {
  return (
    <RevealSection id="alumni" className="b-section overflow-hidden" aria-labelledby="b-hum-title">
      <div className="b-wrap">
        <div className="text-center">
          <p className="b-eyebrow" data-reveal="up">
            Humans of Greenwood
          </p>
          <h2 id="b-hum-title" className="b-h2 mx-auto mt-5 max-w-[14ch]" data-split>
            Parents, in their own words.
          </h2>
        </div>
        <ul className="mt-12 grid gap-12 lg:grid-cols-3 lg:gap-6">
          {testimonials.map((t, i) => (
            <li key={`${i}-${t.by}`} className={OFFSETS[i]}>
              <figure data-reveal="wobble">
                <blockquote className="bubble" style={{ "--c": COLORS[i] } as React.CSSProperties}>
                  <IQuote size={28} className="text-[var(--green)]" />
                  <p className="mt-5 font-[family-name:var(--font-instrument)] text-[clamp(18px,1.4vw,24px)] font-medium leading-[1.4] tracking-[-0.01em]">
                    {t.quote}
                  </p>
                </blockquote>
                <figcaption className="mt-9 flex items-center gap-3 pl-6">
                  <span className="grid size-12 place-items-center rounded-full bg-white text-[var(--green-d)] shadow-[0_6px_16px_-8px_rgba(19,38,29,.35)] font-[family-name:var(--font-instrument)] text-[20px] font-semibold" aria-hidden>
                    {t.by.replace("Parents of ", "").slice(0, 1)}
                  </span>
                  <span>
                    <span className="b-display block text-[20px]">{t.by}</span>
                    <span className="b-mono text-[12px] uppercase tracking-[0.12em] opacity-70">{t.cls}</span>
                    {statusOf(t) && <Placeholder status={statusOf(t)!} className="ml-2 align-middle" />}
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
        {/* The section is the nav's "Alumni" anchor on B, so it leads on to B's alumni network. */}
        <div className="mt-14 flex justify-center" data-reveal="up">
          <Link href={alumniHref("b")} className="b-btn b-btn--ink">
            <span className="b-btn-in">Former students: the alumni network</span>
          </Link>
        </div>
      </div>
    </RevealSection>
  );
}
