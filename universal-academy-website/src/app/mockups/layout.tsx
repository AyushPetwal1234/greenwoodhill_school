import type { Metadata } from "next";
import FormsProvider from "@/components/shared/forms/FormsProvider";
import SmoothScroll from "@/components/shared/SmoothScroll";
import Header from "@/components/e/Header";
import { fraunces, jakarta } from "@/app/e/fonts";
import "@/app/e/e.css";
import "@/components/mockups/shared/mockups.css";

export const metadata: Metadata = {
  title: "Final 2 hero mockups · Greenwood Hills School, Dehradun",
  description: "Three hero directions for Final 2. Not indexed.",
  robots: { index: false, follow: false },
};

/** Same fonts, palette and header as /e, so each mockup is judged in place. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-e ${fraunces.variable} ${jakarta.variable}`}>
      <SmoothScroll>
        <FormsProvider theme={"e" as unknown as "a"}>
          <Header />
          <main>{children}</main>
        </FormsProvider>
      </SmoothScroll>
    </div>
  );
}
