import type { Metadata } from "next";
import type { Alumnus } from "@/content/alumni";
import Jobs from "@/components/alumni/portal/Jobs";
import { PageHead } from "@/components/alumni/portal/ui";
import { requireUser } from "@/lib/alumni/auth";
import { getData } from "@/lib/alumni/store";

export const metadata: Metadata = { title: "Jobs & internships" };

export default async function JobsPage() {
  const [, { alumni, jobs }] = await Promise.all([requireUser(), getData()]);
  const posters: Record<string, Alumnus> = {};
  for (const j of jobs) {
    const a = alumni.find((x) => x.id === j.postedBy);
    if (a) posters[a.id] = { ...a, email: "", phone: "", linkedin: "" };
  }
  return (
    <div className="al-page">
      <PageHead eyebrow="Careers" title={<>Jobs & <em>internships</em></>} lede="Opportunities posted by alumni, for alumni and for senior students. Filter by type, or post one yourself." />
      <Jobs jobs={jobs} posters={posters} />
    </div>
  );
}
