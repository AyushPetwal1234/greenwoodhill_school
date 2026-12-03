"use client";

import { useEffect, useId, useRef, useState } from "react";
import "./signin-menu.css";
import { alumniHref } from "@/lib/concept";

/**
 * "Sign in" chooser for the homepage navs: Students & parents · Staff · Alumni. The trigger keeps each
 * direction's own button class; the popover is shared. Closes on Escape, outside click or picking a link.
 */
export default function SignInMenu({ dir, className, children, label = "Sign in" }: { dir: "a" | "b" | "c"; className?: string; children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const items = [
    { href: `/${dir}/student`, t: "Students & parents", s: "Timetable, homework, marks, classes" },
    { href: `/${dir}/teacher`, t: "Staff", s: "Register, classroom, gradebook" },
    { href: alumniHref(dir, "/alumni/login"), t: "Alumni", s: "The alumni network" },
  ];

  return (
    <div className="uasm" ref={root} data-dir={dir}>
      <button ref={btn} type="button" className={className} aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen((o) => !o)}>
        {children}
      </button>
      <div id={id} className="uasm__pop" hidden={!open}>
        <p className="uasm__h">Sign in as</p>
        <ul>
          {items.map((i) => (
            <li key={i.href}>
              <a href={i.href} onClick={() => setOpen(false)}>
                <strong>{i.t}</strong>
                <span>{i.s}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
