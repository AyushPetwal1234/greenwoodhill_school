"use client";

import { useState } from "react";
import clsx from "clsx";
import ToConfirm from "@/components/r2/ToConfirm";
import type { Status } from "@/content/school";
import Icon from "./icons";

/** Admission steps. Desktop shows every step; on phones each step is an accordion row (first one open). */
export default function Steps({ items }: { items: { id: string; title: string; body: string; status: Status }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <ol className="d-steps">
      {items.map((s, i) => (
        <li key={s.id} className={clsx(open === i && "is-open")}>
          <span>{i + 1}</span>
          <div>
            <button type="button" className="d-steps__h" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              <b>{s.title}</b>
              <Icon name="chevD" size={16} />
            </button>
            {s.status !== "real" && <ToConfirm status={s.status} className="d-tag" />}
            <p>{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
