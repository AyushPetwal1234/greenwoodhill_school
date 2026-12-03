import Icon from "@/components/d/icons";
import { getPublicCms } from "@/lib/cms/public";

/** The public downloads list (syllabus, date sheets, fee structure, forms and other visible documents). */
export default async function DownloadsLive({ variant }: { variant: "d" | "e" }) {
  const { downloads } = await getPublicCms();
  if (!downloads.length) return <p className="d-fine">No documents have been posted yet.</p>;
  if (variant === "d")
    return (
      <ul className="d-dl__list">
        {downloads.map((d) => (
          <li key={d.id}><a href={d.href}><Icon name="download" size={18} /> {d.title}</a></li>
        ))}
      </ul>
    );
  return (
    <div className="dl" data-r>
      {downloads.map((d) => <a key={d.id} href={d.href}>{d.title}</a>)}
    </div>
  );
}
