import { PageHead } from "@/components/admin/Shell";
import ContentManager, { type DocOpt } from "@/components/admin/ContentManager";
import { requireAdmin } from "@/lib/cms/auth";
import { listNotices } from "@/lib/cms/content";
import { listDocs } from "@/lib/cms/documents";

export const metadata = { title: "Notices and circulars" };

export default async function Page() {
  await requireAdmin();
  const [items, docs] = await Promise.all([listNotices(), listDocs()]);
  const opts: DocOpt[] = docs.map((d) => ({ id: d.id, title: d.title, ext: d.ext }));
  return (
    <>
      <PageHead title="Notices and circulars" lead="Post news, circulars and date sheets. Expired notices drop off the site by themselves." />
      <ContentManager kind="notices" items={items} docs={opts} />
    </>
  );
}
