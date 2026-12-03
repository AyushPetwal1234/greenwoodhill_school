import { PageHead } from "@/components/admin/Shell";
import EnquiriesAdmin from "@/components/admin/EnquiriesAdmin";
import { requireAdmin } from "@/lib/cms/auth";
import { listEnquiries } from "@/lib/cms/enquiries";

export const metadata = { title: "Enquiries" };

export default async function Page() {
  await requireAdmin();
  const items = await listEnquiries();
  return (
    <>
      <PageHead title="Enquiries" lead="Admission, visit, sports, transport and defence-family forms from the website. Mark each as contacted or closed and keep notes." />
      <EnquiriesAdmin items={items.map((e) => ({ ref: e.ref, kind: e.kind, kindLabel: e.kindLabel, at: e.at, name: e.name, phone: e.phone, data: Object.entries(e.data).filter(([k]) => !k.startsWith("_")).map(([k, v]) => [k, Array.isArray(v) ? v.join(", ") : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v)] as [string, string]), meta: e.meta }))} />
    </>
  );
}
