import Shell from "@/components/admin/Shell";
import { requireAdmin } from "@/lib/cms/auth";
import { attention } from "@/lib/cms/dashboard";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const a = await attention();
  return (
    <Shell user={user} counts={{ voices: a.pending, enquiries: a.newEnquiries, disclosure: a.missingDocs }}>
      {children}
    </Shell>
  );
}
