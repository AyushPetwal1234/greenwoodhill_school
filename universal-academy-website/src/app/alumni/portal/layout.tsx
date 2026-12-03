import type { Metadata } from "next";
import Shell from "@/components/alumni/portal/Shell";
import type { PaletteItem } from "@/components/alumni/portal/Palette";
import { BATCHES } from "@/content/alumni";
import { school } from "@/content/school";
import { requireUser } from "@/lib/alumni/auth";
import { getData } from "@/lib/alumni/store";
import { cityName, fmtDate } from "@/lib/alumni/util";
import { getConcept } from "@/lib/concept-server";

export const metadata: Metadata = { title: { default: "Portal", template: `%s · ${school.short} Alumni portal` } };

const PAGES: PaletteItem[] = [
  { group: "Go to", label: "Home", href: "/alumni/portal", icon: "home" },
  { group: "Go to", label: "Directory", sub: "Search and filter all alumni", href: "/alumni/portal/directory", icon: "users" },
  { group: "Go to", label: "Batches", href: "/alumni/portal/batch", icon: "grid" },
  { group: "Go to", label: "Events", sub: "RSVP and past gatherings", href: "/alumni/portal/events", icon: "calendar" },
  { group: "Go to", label: "Jobs & internships", href: "/alumni/portal/jobs", icon: "briefcase" },
  { group: "Go to", label: "Mentoring", sub: "Student requests and your offer", href: "/alumni/portal/mentoring", icon: "hands" },
  { group: "Go to", label: "Newsletter", href: "/alumni/portal/newsletter", icon: "mail" },
  { group: "Go to", label: "Gallery", href: "/alumni/portal/gallery", icon: "image" },
  { group: "Go to", label: "My profile", sub: "Edit details and privacy", href: "/alumni/portal/me", icon: "user" },
];

/** Server-side gate: signed-out visitors are redirected to /alumni/login before anything renders. */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const [user, { alumni, events, jobs }, concept] = await Promise.all([requireUser(), getData(), getConcept()]);

  // Command-palette index. Unlisted alumni are left out, and a city is searchable only when its owner shows it.
  const people: PaletteItem[] = alumni
    .filter((a) => a.privacy.listed && a.id !== user.id)
    .map((a) => ({ group: "People", label: a.name, sub: `Class of ${a.batch} · ${a.title}${a.organisation ? `, ${a.organisation}` : ""}${a.privacy.showCity ? ` · ${cityName(a.city)}` : ""}`, href: `/alumni/portal/people/${a.id}`, personId: a.id }));
  const batches: PaletteItem[] = [user.batch, ...[...BATCHES].reverse().filter((b) => b !== user.batch)].map((b) => ({
    group: "Batches",
    label: `Class of ${b}`,
    sub: b === user.batch ? "Your batch" : `${alumni.filter((a) => a.batch === b && a.privacy.listed).length} on the portal`,
    href: `/alumni/portal/batch/${b}`,
    icon: "grid",
  }));
  const evs: PaletteItem[] = events
    .filter((e) => !e.past)
    .map((e) => ({ group: "Events", label: e.title, sub: `${fmtDate(e.date, { day: "numeric", month: "short", year: "numeric" })} · ${e.venue}`, href: `/alumni/portal/events#ev-${e.id}`, icon: "calendar" }));
  const js: PaletteItem[] = jobs.map((j) => ({ group: "Jobs", label: j.title, sub: `${j.company} · ${j.location} · ${j.type}`, href: `/alumni/portal/jobs#job-${j.id}`, icon: "briefcase" }));

  return (
    <Shell user={{ id: user.id, name: user.name, batch: user.batch }} concept={concept} palette={[...PAGES, ...people, ...batches, ...evs, ...js]}>
      {children}
    </Shell>
  );
}
