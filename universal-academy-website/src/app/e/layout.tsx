import type { Metadata } from "next";
import { cookies } from "next/headers";
import { school } from "@/content/school";
import FormsProvider from "@/components/shared/forms/FormsProvider";
import SmoothScroll from "@/components/shared/SmoothScroll";
import EdCursor from "@/components/e/EdCursor";
import Intro from "@/components/e/Intro";
import QuietMarkers from "@/components/e/QuietMarkers";
import PageTransition from "@/components/e/PageTransition";
import { fraunces, jakarta } from "./fonts";
import "./e.css";
import "./book.css";

export const metadata: Metadata = {
  title: `${school.fullName} · Final 2 · Open Book`,
  description: `${school.board} (${school.boardExams}) co-ed day school, ${school.grades}, Mothrowala, Dehradun. Demo concept.`,
  robots: { index: false, follow: false },
};

/** Same name as SEEN_KEY in Intro.tsx. Not imported: Intro is a client module, so on the server its string export is only a reference object and `has()` never matched (the intro replayed on every visit). */
const SEEN_COOKIE = "ua-e-seen";

/** Wrapper for the Final 2 · Open Book concept (built around the school's crest). */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const first = !(await cookies()).has(SEEN_COOKIE);
  return (
    <div className={`dir-e ${fraunces.variable} ${jakarta.variable}`} data-e-intro={first ? "1" : undefined}>
      <SmoothScroll>
        {/* The shared modal types its theme as a | b | c; "e" is skinned in e.css. */}
        <FormsProvider theme={"e" as unknown as "a"}>{children}</FormsProvider>
        <Intro />
        <PageTransition />
        <QuietMarkers />
      </SmoothScroll>
      <EdCursor />
    </div>
  );
}
