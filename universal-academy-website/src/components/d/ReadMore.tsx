"use client";

import { useState, type ReactNode } from "react";
import clsx from "clsx";

/** On phones only: clamps long text to a few lines with a "Read more" button. From 640px up it shows everything. */
export default function ReadMore({ children, lines = 4, className }: { children: ReactNode; lines?: number; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={clsx("d-rm", open && "is-open", className)} style={{ ["--rm-lines" as string]: lines }}>
      <div className="d-rm__in">{children}</div>
      <button type="button" className="d-rm__b" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? "Show less" : "Read more"}
      </button>
    </div>
  );
}
