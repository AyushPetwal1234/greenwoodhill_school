import type { Metadata } from "next";
import { figtree, instrument } from "@/fonts";
import { bricolageVar, caveat } from "./fonts";
import SmoothScroll from "@/components/shared/SmoothScroll";
import FormsProvider from "@/components/shared/forms/FormsProvider";
import "./b.css";

export const metadata: Metadata = { title: "B · Every Week Is a Story" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-b ${bricolageVar.variable} ${caveat.variable} ${figtree.variable} ${instrument.variable}`}>
      <SmoothScroll>
        <FormsProvider theme="b">{children}</FormsProvider>
      </SmoothScroll>
    </div>
  );
}
