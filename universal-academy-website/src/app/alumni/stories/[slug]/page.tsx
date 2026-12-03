import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SEED_ALUMNI, STORIES } from "@/content/alumni";
import Avatar from "@/components/alumni/Avatar";
import Icon from "@/components/alumni/icons";
import { place, yy } from "@/lib/alumni/util";

export function generateStaticParams() {
  return STORIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = STORIES.find((x) => x.slug === slug);
  return { title: s ? s.title : "Story" };
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = STORIES.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const s = STORIES[i];
  const a = SEED_ALUMNI.find((x) => x.id === s.alumnusId)!;
  const next = STORIES[(i + 1) % STORIES.length];

  return (
    <main id="al-main" className="al-storypage">
      <nav className="al-crumbs" aria-label="Breadcrumb">
        <Link href="/alumni#stories">
          <Icon name="arrow" size={16} style={{ transform: "rotate(180deg)" }} /> All stories
        </Link>
      </nav>
      <article>
        <header className="al-storypage__head">
          <span className="al-story__kind" data-kind={s.kind}>
            {s.kind}
          </span>
          <span className="al-storypage__num" aria-hidden>
            {yy(a.batch)}
          </span>
          <h1 className="al-h1 al-h1--story">{s.title}</h1>
          <p className="al-lede">{s.dek}</p>
          <div className="al-storypage__by">
            <Avatar id={a.id} name={a.name} size={52} ring />
            <div>
              <b>{a.name}</b>
              <p className="al-mono al-dim">
                Class of {a.batch} · {a.title} · {place(a)}
              </p>
            </div>
            <span className="al-mono al-dim">{s.minutes} min read · demo story</span>
          </div>
        </header>
        <div className="al-storypage__body">
          <p>{s.body[0]}</p>
          <blockquote>
            <p>“{s.quote}”</p>
          </blockquote>
          {s.body.slice(1).map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          <p className="al-note">This story and the person in it are fictional, written to show how the alumni portal presents stories.</p>
        </div>
      </article>
      <Link href={`/alumni/stories/${next.slug}`} className="al-storypage__next al-glass">
        <span className="al-mono al-dim">Next story · {next.kind}</span>
        <span className="al-storypage__nexttitle">{next.title}</span>
        <Icon name="arrow" size={22} />
      </Link>
    </main>
  );
}
