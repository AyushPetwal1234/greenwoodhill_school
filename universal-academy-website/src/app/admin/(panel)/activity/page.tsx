import { PageHead } from "@/components/admin/Shell";
import { Empty } from "@/components/admin/ui";
import { fmtStamp } from "@/lib/cms/format";
import { listActivity } from "@/lib/cms/activity";
import { requireAdmin } from "@/lib/cms/auth";

export const metadata = { title: "Activity" };

export default async function Page() {
  await requireAdmin();
  const act = await listActivity(200);
  return (
    <>
      <PageHead title="Activity" lead="Who changed what, and when. The latest 200 changes." />
      <div className="adm-card">
        {act.length ? (
          <div className="adm-list">
            {act.map((x) => (
              <div key={x.id} className="adm-row" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
                <div className="adm-row__t"><b style={{ whiteSpace: "normal" }}>{x.by} · {x.action}</b><span>{x.target}</span></div>
                <time dateTime={x.at} style={{ color: "var(--mut)", fontSize: 13.5 }}>{fmtStamp(x.at)}</time>
              </div>
            ))}
          </div>
        ) : (
          <Empty title="No changes yet" text="Every upload, edit, approval and setting change is listed here." />
        )}
      </div>
    </>
  );
}
