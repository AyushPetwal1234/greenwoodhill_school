import { PageHead } from "@/components/admin/Shell";
import DisclosureAdmin from "@/components/admin/DisclosureAdmin";
import { requireAdmin } from "@/lib/cms/auth";
import { completeness, liveDisclosure } from "@/lib/cms/disclosure";
import { listDocs } from "@/lib/cms/documents";

export const metadata = { title: "Mandatory disclosure" };

export default async function Page() {
  await requireAdmin();
  const [sections, docs] = await Promise.all([liveDisclosure(), listDocs()]);
  const c = completeness(sections);
  return (
    <>
      <PageHead title="Mandatory disclosure" lead="Mandatory public disclosure, sections A to E. Edit a row, attach the document from your library and mark it confirmed. The public page updates at once." />
      <DisclosureAdmin
        sections={sections}
        docs={docs.filter((d) => d.ext !== "xlsx" || true).map((d) => ({ id: d.id, title: d.title, ext: d.ext, category: d.category, visible: d.visible }))}
        meter={{ total: c.total, done: c.done, pct: c.pct, missing: c.missing.map((r) => r.id) }}
      />
    </>
  );
}
