import { PageHead } from "@/components/admin/Shell";
import WeekEditor from "@/components/admin/WeekEditor";
import { requireAdmin } from "@/lib/cms/auth";
import { getWeek, mediaLibrary } from "@/lib/cms/content";
import { docUrl, listDocs } from "@/lib/cms/documents";

export const metadata = { title: "This week at school" };

export default async function Page() {
  await requireAdmin();
  const [week, docs] = await Promise.all([getWeek(), listDocs()]);
  const uploads = docs.filter((d) => d.ext === "jpg" || d.ext === "png").map((d) => ({ id: d.id, title: d.title, src: docUrl(d) }));
  return (
    <>
      <PageHead title="This week at school" lead="The day-by-day story on both home pages. Change a caption or pick a different photo; the site updates when you save." />
      <WeekEditor week={week} library={mediaLibrary} uploads={uploads} />
    </>
  );
}
