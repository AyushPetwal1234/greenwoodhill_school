import Link from "next/link";
import clsx from "clsx";
import type { Theme } from "@/components/student/themes";
import DashMotion from "@/components/student/DashMotion";
import "./lms.css";

export type Tab = { href: string; label: string; count?: number; on?: boolean };

/**
 * Frame for every LMS page in both portals: the direction's dashboard tokens (sx--{theme}), A-style motion
 * (DashMotion: headline split, tile reveals, ambient mist), a hero with breadcrumbs, and tabs.
 */
export default function LmsShell({
  theme,
  kicker,
  title,
  em,
  lede,
  crumbs,
  tabs,
  tools,
  children,
  role,
}: {
  theme: Theme;
  kicker: string;
  title: string;
  em?: string;
  lede?: React.ReactNode;
  crumbs: { href: string; label: string }[];
  tabs?: Tab[];
  tools?: React.ReactNode;
  children: React.ReactNode;
  role: "teacher" | "student";
}) {
  return (
    <div id="sx-root" className={clsx("sx", "sx-pre", `sx--${theme}`, "lx", `lx--${role}`)} suppressHydrationWarning>
      <DashMotion theme={theme} root="#sx-root" />
      <div className="lx-page">
        <section className="sx-hello lx-hero" aria-labelledby="sx-hello-title">
          <nav className="lx-crumbs" aria-label="Breadcrumb">
            <ol>
              {crumbs.map((c) => (
                <li key={c.href}>
                  <Link href={c.href}>{c.label}</Link>
                </li>
              ))}
            </ol>
          </nav>
          <p className="sx-hello__kicker">{kicker}</p>
          <div className="sx-hello__title-wrap">
            <h1 id="sx-hello-title" className="sx-hello__title">
              {title} {em && <em>{em}</em>}
            </h1>
          </div>
          {lede && <div className="sx-hello__meta lx-hero__lede">{lede}</div>}
          {tools && <div className="sx-hello__tools">{tools}</div>}
        </section>
        {tabs && (
          <nav className="lx-tabs" aria-label="Class sections">
            <ul>
              {tabs.map((t) => (
                <li key={t.href}>
                  <Link href={t.href} className={clsx("lx-tab", t.on && "is-on")} aria-current={t.on ? "page" : undefined}>
                    {t.label}
                    {t.count !== undefined && <span className="lx-tab__n">{t.count}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="lx-body">{children}</div>
      </div>
    </div>
  );
}
