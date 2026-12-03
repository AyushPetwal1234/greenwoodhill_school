import Image from "next/image";
import type { Metadata } from "next";
import { brand } from "@/content/media";
import NotFoundLinks from "@/components/shared/NotFoundLinks";
import { getConcept } from "@/lib/concept-server";

export const metadata: Metadata = { title: "Page not found" };

/** One 404 for the whole demo; its links lead back into the concept (A, B or C) the visitor was in. */
export default async function NotFound() {
  const remembered = await getConcept();
  return (
    <main className="grid min-h-dvh place-items-center bg-[#0c1210] px-5 py-16 text-center text-white">
      <div className="flex max-w-[34rem] flex-col items-center gap-5">
        <Image src={brand.crest.src} width={56} height={58} alt="Greenwood Hills School crest" />
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/55">404 · Page not found</p>
        <h1 className="text-[clamp(30px,5vw,48px)] font-semibold leading-tight">This page isn’t part of the site.</h1>
        <p className="text-[15px] leading-relaxed text-white/70">The link may be old, or the page hasn’t been built for this demo yet.</p>
        <NotFoundLinks remembered={remembered} />
      </div>
    </main>
  );
}
