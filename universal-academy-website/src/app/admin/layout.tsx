import type { Metadata } from "next";
import { hanken } from "@/fonts";
import "./admin.css";

export const metadata: Metadata = { title: { default: "Staff admin", template: "%s · Staff admin" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className={`adm ${hanken.variable}`}>{children}</div>;
}
