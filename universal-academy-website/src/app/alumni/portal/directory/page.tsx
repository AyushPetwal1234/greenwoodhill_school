import type { Metadata } from "next";
import { BATCHES, CITIES, INDUSTRIES } from "@/content/alumni";
import Directory from "@/components/alumni/portal/Directory";
import { PageHead } from "@/components/alumni/portal/ui";
import { requireUser } from "@/lib/alumni/auth";
import { getData } from "@/lib/alumni/store";

export const metadata: Metadata = { title: "Directory" };

export default async function DirectoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [user, { alumni }, sp] = await Promise.all([requireUser(), getData(), searchParams]);
  // Privacy first: unlisted members never leave the server (except your own card).
  // Hidden contact fields are blanked here too, so they never reach the browser.
  const listed = alumni
    .filter((a) => a.privacy.listed || a.id === user.id)
    .map((a) =>
      a.id === user.id
        ? a
        : { ...a, email: a.privacy.showEmail ? a.email : "", phone: a.privacy.showPhone ? a.phone : "", city: a.privacy.showCity ? a.city : "", linkedin: "" },
    )
    .sort((a, b) => b.batch - a.batch || a.name.localeCompare(b.name));
  const hidden = alumni.length - listed.length;
  const usedCities = new Set(listed.filter((a) => a.privacy.showCity).map((a) => a.city));
  const batch = typeof sp.batch === "string" && BATCHES.includes(Number(sp.batch)) ? sp.batch : undefined;

  return (
    <div className="al-page">
      <PageHead eyebrow="Alumni directory" title={<>Find your <em>people</em></>} lede="Search by name, or filter by batch, profession, location and industry. What you see follows each member’s privacy settings." />
      <Directory
        people={listed}
        viewerId={user.id}
        hidden={hidden}
        batches={[...BATCHES].reverse()}
        professions={[...new Set(listed.map((a) => a.profession))].sort()}
        cities={CITIES.filter((c) => usedCities.has(c.id)).map((c) => ({ value: c.id, label: c.country === "India" ? c.name : `${c.name}, ${c.country}` }))}
        industries={INDUSTRIES.filter((i) => listed.some((a) => a.industry === i))}
        initialBatch={batch}
      />
    </div>
  );
}
