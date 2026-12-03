"use client";

import { useState, type ReactNode } from "react";
import clsx from "clsx";
import Icon from "./icons";

/** Keeps a long shared module to a teaser height, with a clear button to open all of it. `phone` limits the teaser to phones. */
export default function Collapse({ children, max = 560, phoneMax, phone, more = "Show everything", less = "Show less", className }: { children: ReactNode; max?: number; phone?: boolean; phoneMax?: number; more?: string; less?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={clsx("d-collapse", phone && "d-collapse--ph", open && "is-open", className)} style={{ ["--cmax" as string]: `${max}px`, ["--cph" as string]: `${phoneMax ?? max}px` }}>
      <div className="d-collapse__in">{children}</div>
      <button type="button" className="d-btn d-btn--line d-collapse__b" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? less : more} <Icon name="chevD" size={16} style={{ transform: open ? "rotate(180deg)" : undefined }} />
      </button>
    </div>
  );
}
