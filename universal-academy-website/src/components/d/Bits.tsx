import type { ReactNode } from "react";
import clsx from "clsx";
import Reveal from "./Reveal";

/** Section heading: small hand-written kicker, serif title, one-line sub. */
export function Head({ kicker, title, sub, className, tone }: { kicker?: string; title: ReactNode; sub?: ReactNode; className?: string; tone?: "light" }) {
  return (
    <Reveal className={clsx("d-head2", tone === "light" && "d-head2--light", className)}>
      {kicker && <p className="d-kicker">{kicker}</p>}
      <h2 className="d-h2">{title}</h2>
      {sub && <p className="d-sub">{sub}</p>}
    </Reveal>
  );
}

export function Section({ id, className, children, label }: { id?: string; className?: string; children: ReactNode; label?: string }) {
  return (
    <section id={id} className={clsx("d-sec", className)} aria-label={label}>
      <div className="d-wrap">{children}</div>
    </section>
  );
}

/** The one small demo note per page. */
export function DemoNote() {
  return <p className="d-demo">Demo · sample data. Anything marked “to confirm” is not final.</p>;
}
