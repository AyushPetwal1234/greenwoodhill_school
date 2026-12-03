"use client";

import { usePathname } from "next/navigation";
import { CONCEPT_META, conceptFromPath, conceptHome, type Concept } from "@/lib/concept";

/** The way back from a 404: the concept in the URL (/b/…), else the one remembered from the last visit. */
export default function NotFoundLinks({ remembered }: { remembered: Concept | null }) {
  const path = usePathname();
  const inConcept = conceptFromPath(path);
  const c = inConcept ?? remembered;
  const alumni = path.startsWith("/alumni");
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <a href={conceptHome(c)} className="inline-flex h-12 items-center rounded-full bg-[#EF6136] px-6 text-sm font-semibold text-white">
        {c ? `Back to the homepage · ${CONCEPT_META[c].key}` : "Back to the overview"}
      </a>
      {alumni ? (
        <a href="/alumni" className="inline-flex h-12 items-center rounded-full px-6 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10">
          Alumni home
        </a>
      ) : c && path.startsWith(`/${c}/student`) ? (
        <a href={`/${c}/student`} className="inline-flex h-12 items-center rounded-full px-6 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10">
          Student dashboard
        </a>
      ) : c && path.startsWith(`/${c}/teacher`) ? (
        <a href={`/${c}/teacher`} className="inline-flex h-12 items-center rounded-full px-6 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10">
          Staff portal
        </a>
      ) : null}
    </div>
  );
}
