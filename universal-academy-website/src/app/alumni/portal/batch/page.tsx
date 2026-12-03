import Link from "next/link";
import type { Metadata } from "next";
import { BATCHES } from "@/content/alumni";
import Avatar from "@/components/alumni/Avatar";
import { PageHead } from "@/components/alumni/portal/ui";
import { requireUser } from "@/lib/alumni/auth";
import { getData } from "@/lib/alumni/store";
import { spanStyle, yy } from "@/lib/alumni/util";

export const metadata: Metadata = { title: "Batches" };

export default async function BatchesPage() {
  const [user, { alumni }] = await Promise.all([requireUser(), getData()]);
  const years = [...BATCHES].reverse();
  return (
    <div className="al-page">
      <PageHead eyebrow="Batch-wise pages" title={<>Every year, <em>its own page</em></>} lede="Classmates, batch reps, the next reunion and the class photo for each passing-out year." />
      <div className="al-gridwrap">
        <ul className="al-grid">
          {years.map((b, i) => {
            const list = alumni.filter((a) => a.batch === b);
            const reps = list.filter((a) => a.rep);
            return (
              <li key={b} style={spanStyle(i, years.length, [2, 3, 4, 4])}>
                <Link href={`/alumni/portal/batch/${b}`} className="al-batchcard al-glass" data-mine={b === user.batch || undefined} aria-label={`Class of ${b}, ${list.length} alumni`}>
                  <span className="al-batchcard__yy" aria-hidden>
                    {yy(b)}
                  </span>
                  <span className="al-batchcard__meta">
                    <b>Class of {b}</b>
                    <span className="al-mono al-dim">
                      {list.length} alumni{b === user.batch ? " · your batch" : ""}
                    </span>
                  </span>
                  <span className="al-batchcard__faces" aria-hidden>
                    {reps.slice(0, 3).map((a) => (
                      <Avatar key={a.id} id={a.id} name={a.name} size={24} />
                    ))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
