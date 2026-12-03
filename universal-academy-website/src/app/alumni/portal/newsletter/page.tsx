import Link from "next/link";
import type { Metadata } from "next";
import { NEWS, NEWSLETTER } from "@/content/alumni";
import { PageHead } from "@/components/alumni/portal/ui";
import { SubscribeForm } from "@/components/alumni/PublicForms";
import { requireUser } from "@/lib/alumni/auth";
import { fmtDate } from "@/lib/alumni/util";

export const metadata: Metadata = { title: "Newsletter" };

export default async function NewsletterPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [, sp] = await Promise.all([requireUser(), searchParams]);
  const no = Number(sp.issue) || NEWSLETTER[0].no;
  const issue = NEWSLETTER.find((i) => i.no === no) ?? NEWSLETTER[0];

  return (
    <div className="al-page">
      <PageHead eyebrow="News & e-bulletin" title={<>The alumni <em>bulletin</em></>} lede="Four issues a year: reunions, opportunities and stories from every batch. Demo issues below." />
      <div className="al-nl">
        <nav className="al-nl__list" aria-label="Issues">
          <ol>
            {NEWSLETTER.map((i) => (
              <li key={i.no}>
                <Link href={`/alumni/portal/newsletter?issue=${i.no}`} aria-current={i.no === issue.no ? "page" : undefined} className="al-glass">
                  <span className="al-nl__no">{String(i.no).padStart(2, "0")}</span>
                  <span>
                    <b>{i.title}</b>
                    <small className="al-mono al-dim">{fmtDate(i.date, { month: "long", year: "numeric" })}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <div className="al-panel al-glass">
            <h2 className="al-h3">Get it by email</h2>
            <SubscribeForm />
          </div>
        </nav>

        <article className="al-issue al-glass" aria-labelledby="al-issue-title">
          <header>
            <p className="al-eyebrow">
              Issue {String(issue.no).padStart(2, "0")} · {fmtDate(issue.date, { day: "numeric", month: "long", year: "numeric" })}
            </p>
            <span className="al-issue__no" aria-hidden>
              {String(issue.no).padStart(2, "0")}
            </span>
            <h2 id="al-issue-title" className="al-issue__title">
              {issue.title}
            </h2>
            <p className="al-lede">{issue.lead}</p>
          </header>
          {issue.sections.map((s) => (
            <section key={s.heading}>
              <h3>{s.heading}</h3>
              <p>{s.body}</p>
            </section>
          ))}
          <footer className="al-note">Demo issue written for the portal preview. Names and events are fictional.</footer>
        </article>
      </div>

      <section className="al-psec" aria-labelledby="al-updates">
        <h2 id="al-updates" className="al-h2s">
          Updates
        </h2>
        <ul className="al-news al-news--portal">
          {NEWS.map((n) => (
            <li key={n.id}>
              <p className="al-mono al-dim">
                <span className="al-tag">{n.tag}</span> {fmtDate(n.date)}
              </p>
              <h3>{n.title}</h3>
              <p>{n.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
