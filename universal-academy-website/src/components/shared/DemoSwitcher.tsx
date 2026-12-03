"use client";

import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import clsx from "clsx";
import { CONCEPT_COOKIE, CONCEPTS, CONCEPT_META, conceptFromPath, isConcept, type Concept } from "@/lib/concept";

const ITEMS = [
  { href: "/", key: "All", name: "Overview of all directions" },
  ...CONCEPTS.map((c) => ({ href: `/${c}`, key: CONCEPT_META[c].key, name: CONCEPT_META[c].label })),
];

/** Sub-pages that exist in each concept. The same place is kept only when the target has it. */
const SUBPAGES: Record<Concept, string[]> = {
  a: ["student", "teacher"],
  b: ["student", "teacher"],
  c: ["student", "teacher"],
  d: ["admissions", "sports", "transport", "disclosure", "student", "teacher"],
  e: ["admissions", "sports", "transport", "disclosure", "student", "teacher"],
};

const noop = () => () => {};
const readCookie = () => document.cookie.split("; ").find((c) => c.startsWith(`${CONCEPT_COOKIE}=`))?.split("=")[1] ?? "";

/** The same place in another concept: /a/student/classes → /b/student/classes when it exists there, else that concept's home. Alumni pages stay put and switch colours. */
function target(path: string, to: Concept) {
  if (conceptFromPath(path)) {
    const sub = path.slice(2);
    const first = sub.split("/")[1];
    return !first || SUBPAGES[to].includes(first) ? `/${to}${sub}` : `/${to}`;
  }
  if (path.startsWith("/alumni")) return `${path}?from=${to}`;
  return `/${to}`;
}

/**
 * Demo control for the presentation: a slim tab on the left edge, mid-height, so it never covers
 * a direction's own hero controls. Opens on hover, focus or tap.
 */
export default function DemoSwitcher() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const cookie = useSyncExternalStore(noop, readCookie, () => "");
  const current: Concept | null = conceptFromPath(path) ?? (path.startsWith("/alumni") && isConcept(cookie) ? cookie : null);

  // The staff admin has its own chrome.
  if (path.startsWith("/admin")) return null;

  return (
    <nav
      aria-label="Demo directions"
      // Hidden on phones: at 390px the tab would sit on top of body text.
      className="fixed top-1/2 z-[90] hidden -translate-y-1/2 font-[family-name:var(--font-plex-mono)] text-[11px] tracking-[0.06em] md:block"
      style={{ left: "env(safe-area-inset-left)" }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <div
        className={clsx(
          "flex items-center rounded-r-2xl bg-[#0c1210]/85 text-white shadow-[0_8px_30px_rgba(0,0,0,.35)] ring-1 ring-white/15 backdrop-blur-md transition-[padding] duration-300",
          open ? "gap-1 py-1.5 pl-1.5 pr-1.5" : "py-0 pl-0 pr-0",
        )}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex h-[76px] w-[22px] items-center justify-center uppercase text-white/70 hover:text-white"
          title="Switch direction"
        >
          <span className="[writing-mode:vertical-rl] rotate-180">Demo</span>
        </button>
        {open && (
          <div className="flex flex-col gap-1">
            {ITEMS.map((d) => {
              const c = d.href.slice(1);
              const on = isConcept(c) ? current === c : path === "/";
              // Plain links (full load): each concept has its own layout, fonts and scroll engine, and the
              // alumni layout only picks up a new concept on a fresh request.
              return (
                <a
                  key={d.key}
                  href={isConcept(c) ? target(path, c) : "/"}
                  title={isConcept(c) && path !== "/" && path !== `/${c}` ? `${d.name} (same page)` : d.name}
                  aria-current={on ? "page" : undefined}
                  className={clsx(
                    "grid h-8 min-w-11 place-items-center rounded-full px-2.5",
                    on ? (d.href === "/" ? "bg-white text-black" : "bg-[#EF6136] text-white") : "text-white/75 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {d.key}
                </a>
              );
            })}
          </div>
        )}
      </div>
    </nav>
  );
}
