import { PageHead } from "@/components/admin/Shell";
import DocumentsClient, { type DocRow } from "@/components/admin/DocumentsClient";
import { requireAdmin } from "@/lib/cms/auth";
import { getWeek, listEvents, listNotices } from "@/lib/cms/content";
import { listDisclosureOverrides } from "@/lib/cms/disclosure";
import { docUrl, listDocs } from "@/lib/cms/documents";

export const metadata = { title: "Documents" };

export default async function Page() {
  await requireAdmin();
  const [docs, ov, notices, events, week] = await Promise.all([listDocs(), listDisclosureOverrides(), listNotices(), listEvents(), getWeek()]);
  const rows: DocRow[] = docs.map((d) => {
    const used: string[] = [];
    for (const [k, v] of Object.entries(ov)) if (v.docId === d.id) used.push(`Disclosure ${k.toUpperCase()}`);
    for (const n of notices) if (n.docId === d.id) used.push(`Notice: ${n.title}`);
    for (const e of events) if (e.docId === d.id) used.push(`Event: ${e.title}`);
    for (const x of week.days) if (x.docId === d.id) used.push(`This week: ${x.day}`);
    return { ...d, url: docUrl(d), used };
  });
  return (
    <>
      <PageHead title="Documents" lead="PDF, JPG, PNG, XLSX and DOCX up to 8 MB. Each file gets a public link that you can attach to a disclosure row, a notice or an event." />
      <DocumentsClient docs={rows} />
    </>
  );
}
