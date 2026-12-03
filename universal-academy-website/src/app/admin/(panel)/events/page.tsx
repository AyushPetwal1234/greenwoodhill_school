import { PageHead } from "@/components/admin/Shell";
import ContentManager, { type DocOpt } from "@/components/admin/ContentManager";
import { requireAdmin } from "@/lib/cms/auth";
import { listEvents } from "@/lib/cms/content";
import { listDocs } from "@/lib/cms/documents";

export const metadata = { title: "Events" };

export default async function Page() {
  await requireAdmin();
  const [items, docs] = await Promise.all([listEvents(), listDocs()]);
  const opts: DocOpt[] = docs.map((d) => ({ id: d.id, title: d.title, ext: d.ext }));
  return (
    <>
      <PageHead title="Events" lead="The Coming up rail on the home page. Past events drop off by themselves." />
      <ContentManager kind="events" items={items} docs={opts} />
    </>
  );
}
