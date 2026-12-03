"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ToastProvider } from "./ui";

export type NavCounts = Partial<Record<"voices" | "enquiries" | "disclosure", number>>;

const I = (d: string) => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const NAV = [
  { href: "/admin", label: "Dashboard", icon: I("M4 13h6V4H4v9Zm10 7h6v-9h-6v9ZM4 20h6v-3H4v3Zm10-12h6V4h-6v4Z"), key: "" },
  { href: "/admin/documents", label: "Documents", icon: I("M7 3h7l5 5v13H7V3Zm7 0v5h5M10 13h6M10 17h6"), key: "" },
  { href: "/admin/disclosure", label: "Disclosure", icon: I("M12 3 4 6v6c0 4.5 3.2 7.5 8 9 4.8-1.5 8-4.5 8-9V6l-8-3Zm-3 9 2 2 4-4"), key: "disclosure" },
  { href: "/admin/notices", label: "Notices", icon: I("M5 9v6h3l6 4V5L8 9H5Zm12 0a4 4 0 0 1 0 6"), key: "" },
  { href: "/admin/events", label: "Events", icon: I("M5 5h14v15H5V5Zm0 5h14M9 3v4m6-4v4"), key: "" },
  { href: "/admin/week", label: "This week", icon: I("M4 6h16M4 12h16M4 18h10"), key: "" },
  { href: "/admin/voices", label: "Student Voices", icon: I("M5 5h14v10H10l-5 4V5Z"), key: "voices" },
  { href: "/admin/enquiries", label: "Enquiries", icon: I("M3 7l9 6 9-6M4 5h16v14H4V5Z"), key: "enquiries" },
  { href: "/admin/settings", label: "Settings", icon: I("M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7-3 2-1-2-4-2 .7a7 7 0 0 0-1.6-1L15 4h-4l-.4 2.7a7 7 0 0 0-1.6 1L7 7 5 11l2 1a7 7 0 0 0 0 2l-2 1 2 4 2-.7a7 7 0 0 0 1.6 1L11 21h4l.4-2.7a7 7 0 0 0 1.6-1l2 .7 2-4-2-1Z"), key: "" },
  { href: "/admin/activity", label: "Activity", icon: I("M4 12h4l3-8 4 16 3-8h2"), key: "" },
];

export default function Shell({ user, counts, children }: { user: { name: string; role: string }; counts: NavCounts; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const on = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  const current = NAV.find((n) => on(n.href));
  async function out() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
  }
  return (
    <ToastProvider>
      <div className="adm-shell" data-open={open ? "" : undefined}>
        <a href="#adm-main" className="adm-skip">Skip to content</a>
        <aside className="adm-side" aria-label="Admin">
          <Link href="/admin" className="adm-brand" onClick={() => setOpen(false)}>
            <Image src="/brand/v2/lockup-horizontal-light.svg" alt="Greenwood Hills School" width={150} height={49} unoptimized />
            <span>Staff admin</span>
          </Link>
          <nav>
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={on(n.href) ? "page" : undefined} onClick={() => setOpen(false)}>
                {n.icon}
                <span>{n.label}</span>
                {n.key && counts[n.key as keyof NavCounts] ? <b>{counts[n.key as keyof NavCounts]}</b> : null}
              </Link>
            ))}
          </nav>
          <div className="adm-side__foot">
            <a href="/d" target="_blank" rel="noopener noreferrer">View site (D) ↗</a>
            <a href="/e" target="_blank" rel="noopener noreferrer">View site (E) ↗</a>
          </div>
        </aside>
        <div className="adm-scrim" onClick={() => setOpen(false)} aria-hidden />
        <div className="adm-col">
          <header className="adm-top">
            <button type="button" className="adm-iconbtn adm-burger" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <p className="adm-top__t">{current?.label ?? "Admin"}</p>
            <div className="adm-user">
              <span className="adm-avatar" aria-hidden>{user.name.split(" ").filter((w) => /^[A-Z]/.test(w) && w !== "Mrs").map((w) => w[0]).join("").slice(0, 2)}</span>
              <span className="adm-user__t"><b>{user.name}</b><small>{user.role}</small></span>
              <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={out}>Sign out</button>
            </div>
          </header>
          <main id="adm-main" className="adm-main" tabIndex={-1}>{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}

export function PageHead({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) {
  return (
    <div className="adm-head">
      <div>
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {children && <div className="adm-head__act">{children}</div>}
    </div>
  );
}
