import type { Metadata } from "next";
import { cormorant, golos, sourceSans, tiro } from "@/fonts";
import SmoothScroll from "@/components/shared/SmoothScroll";
import FormsProvider from "@/components/shared/forms/FormsProvider";
import "./c.css";

export const metadata: Metadata = { title: "C · The Greenwood Standard" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-c ${cormorant.variable} ${sourceSans.variable} ${tiro.variable} ${golos.variable}`}>
      <SmoothScroll>
        <FormsProvider theme="c">{children}</FormsProvider>
      </SmoothScroll>
    </div>
  );
}
