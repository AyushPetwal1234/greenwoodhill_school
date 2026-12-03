import Link from "next/link";
import { PageHead } from "@/components/admin/Shell";
import { fmtStamp } from "@/lib/cms/format";
import { listActivity } from "@/lib/cms/activity";
import { requireAdmin } from "@/lib/cms/auth";
import { istHour } from "@/lib/cms/store";
import { attention } from "@/lib/cms/dashboard";

export const metadata = { title: "Dashboard" };

export default async function Page() {
  const user = await requireAdmin();
  const [a, act] = await Promise.all([attention(), listActivity(6)]);
  const items = [
    { n: a.pending, t: "posts waiting for approval", s: "Student Voices", href: "/admin/voices" },
    { n: a.missingDocs, t: "disclosure rows without a document", s: "Mandatory disclosure", href: "/admin/disclosure" },
    { n: a.expiredNotices.length + a.expiredEvents.length, t: "expired notices and events still listed", s: "They are already hidden from the site. Tidy up when you like.", href: a.expiredNotices.length ? "/admin/notices" : "/admin/events" },
    { n: a.newEnquiries, t: "new enquiries", s: "Admissions, visits, sports, transport", href: "/admin/enquiries" },
  ].filter((i) => i.n > 0);
  const c = a.completeness;
  const hour = istHour();
  return (
    <>
      <PageHead title={`${hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}, ${user.name.split(" ")[1]}`} lead="What is happening on the school website, and what needs you today." />
      <div className="adm-stats">
        {[
          ["Documents", a.counts.documents, "/admin/documents", "in the library"],
          ["Notices", a.counts.notices, "/admin/notices", "live on the site"],
          ["Events", a.counts.events, "/admin/events", "coming up"],
          ["Student posts", a.counts.voices, "/admin/voices", "published"],
          ["Enquiries", a.counts.enquiries, "/admin/enquiries", "received"],
        ].map(([l, n, h, s]) => (
          <Link key={l as string} href={h as string} className="adm-card adm-stat">
            <span>{l}</span>
            <b>{n}</b>
            <small>{s}</small>
          </Link>
        ))}
      </div>
      <div className="adm-two">
        <section className="adm-card adm-card--pad" aria-labelledby="att">
          <h2 className="adm-h2" id="att">Needs attention</h2>
          <div className="adm-attn">
            {items.length ? (
              items.map((i) => (
                <Link key={i.t} href={i.href}>
                  <i>{i.n}</i>
                  <span><b style={{ fontWeight: 650 }}>{i.t}</b><small>{i.s}</small></span>
                </Link>
              ))
            ) : (
              <p className="ok">✓ Nothing needs you right now.</p>
            )}
          </div>
        </section>
        <div style={{ display: "grid", gap: 18 }}>
          <section className="adm-card adm-card--pad" aria-labelledby="dm">
            <h2 className="adm-h2" id="dm">Mandatory disclosure</h2>
            <p style={{ color: "var(--mut)", margin: "4px 0 12px" }}>{c.done} of {c.total} rows complete ({c.pct}%)</p>
            <div className="adm-meter" role="progressbar" aria-valuenow={c.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Disclosure completeness"><i style={{ width: `${c.pct}%` }} /></div>
            <p style={{ marginTop: 14 }}><Link href="/admin/disclosure" className="adm-btn adm-btn--ghost adm-btn--sm">Open disclosure</Link></p>
          </section>
          <section className="adm-card adm-card--pad" aria-labelledby="ac">
            <h2 className="adm-h2" id="ac">Recent activity</h2>
            <div className="adm-attn">
              {act.length ? act.map((x) => <div key={x.id} style={{ padding: "10px 0", borderTop: "1px solid var(--line)" }}><b style={{ fontWeight: 600 }}>{x.by}</b> {x.action}<small style={{ display: "block", color: "var(--mut)" }}>{x.target} · {fmtStamp(x.at)}</small></div>) : <p style={{ color: "var(--mut)", padding: "10px 0" }}>No changes yet.</p>}
            </div>
            <p style={{ marginTop: 10 }}><Link href="/admin/activity" className="adm-btn adm-btn--ghost adm-btn--sm">All activity</Link></p>
          </section>
        </div>
      </div>
    </>
  );
}
