import type { Metadata } from "next";
import { cormorant, golos, instrument } from "@/fonts";
import DemoBadge from "@/components/alumni/DemoBadge";
import { school } from "@/content/school";
import { getConcept } from "@/lib/concept-server";
import "./alumni.css";
import "./concept.css";

export const metadata: Metadata = {
  title: { default: "Alumni", template: `%s · ${school.short} Alumni` },
  description: `${school.fullName} alumni network: demo portal with fictional data.`,
};

export default async function AlumniLayout({ children }: { children: React.ReactNode }) {
  // Shared by all three concepts: the one the visitor came from (src/proxy.ts) tints it and sets its way home.
  const concept = await getConcept();
  return (
    <div className={`al-root ${instrument.variable} ${cormorant.variable} ${golos.variable}`} data-concept={concept ?? undefined}>
      <a href="#al-main" className="al-skip">
        Skip to content
      </a>
      {children}
      <DemoBadge />
    </div>
  );
}
