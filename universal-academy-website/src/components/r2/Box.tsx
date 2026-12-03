import type { ReactNode } from "react";
import clsx from "clsx";
import "./r2.css";

/** Labelled box every stub renders into. Skinned only through the --r2-* variables. */
export default function Box({ name, title, compact, children, className }: { name: string; title?: string; compact?: boolean; children: ReactNode; className?: string }) {
  return (
    <section className={clsx("r2 r2-box", compact && "r2-box--compact", className)} data-r2={name}>
      <p className="r2-label">{name}</p>
      {title && <h3 className="r2-title">{title}</h3>}
      {children}
    </section>
  );
}
