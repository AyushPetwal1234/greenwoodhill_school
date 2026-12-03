import Link from "next/link";
import { school } from "@/content/school";
import Reveal from "./Reveal";
import Icon, { type IconName } from "./icons";

const QUICK: { label: string; hint: string; href: string; icon: IconName }[] = [
  { label: "Admissions", hint: `Apply for ${school.admissionsOpen}`, href: "/d/admissions", icon: "cap" },
  { label: "Results", hint: `${school.boardExams} results and awards`, href: "/d#results", icon: "trophy" },
  { label: "Fees & documents", hint: "Fees and the papers checklist", href: "/d/admissions#fees", icon: "rupee" },
  { label: "Circulars", hint: "Notices and news", href: "/d#news", icon: "bell" },
  { label: "Transfer certificate", hint: "How to request one", href: "/d/disclosure#tc", icon: "doc" },
  { label: "School information", hint: `${school.board} details and documents`, href: "/d/disclosure", icon: "shield" },
];

/** The six links parents come for: a confident band right under the hero, Admissions in orange. */
export function QuickAccess() {
  return (
    <nav className="d-quick" aria-label="Quick access">
      <div className="d-wrap">
        <ul>
          {QUICK.map((q, i) => (
            <Reveal as="li" key={q.label} delay={i * 60}>
              <Link href={q.href} className={i === 0 ? "is-primary" : undefined}>
                <span className="d-quick__i"><Icon name={q.icon} size={22} /></span>
                <span className="d-quick__t">
                  <b>{q.label}</b>
                  <small>{q.hint}</small>
                </span>
                <Icon name="arrow" size={18} className="d-quick__go" />
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </nav>
  );
}
