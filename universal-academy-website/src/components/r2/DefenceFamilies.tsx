"use client";

import { useId, useState, type ReactNode } from "react";
import { defence } from "@/content/r2/defence";
import { phoneDisplay, telHref } from "@/content/r2/contact";
import EnquiryForm from "./EnquiryForm";
import Tag from "./Tag";
import { Chevron, Doc, Home, Book, Phone, Check, Shield, Pin } from "./icons";
import "./r2.css";

const ICONS: Record<string, ReactNode> = {
  near: <Pin size={22} />,
  board: <Book size={22} />,
  mid: <Home size={22} />,
  docs: <Doc size={22} />,
  contact: <Phone size={22} />,
};

/** The school's own admission process, for a family arriving during the year. Only the seat check is to-confirm. */
const STEPS = [
  { t: "Send an enquiry", b: "Use the form below, or call the office. Tell us the class and when you arrive.", s: "real" as const },
  { t: "The office checks the seats", b: "A place depends on seats in the class at the time you join.", s: "to-confirm" as const },
  { t: "Interaction and assessment", b: "An interaction with the child and parents, and for Class I and above a written assessment in English and Mathematics.", s: "real" as const },
  { t: "Provisional admission", b: "Admission stays provisional until the DEO-countersigned transfer certificate and the latest report reach the office, within one month.", s: "real" as const },
];

function Acc({ id, title, meta, children, defaultOpen }: { id: string; title: string; meta?: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="r2-acc" data-open={open ? "" : undefined}>
      <h4>
        <button type="button" id={`${id}-b`} aria-expanded={open} aria-controls={`${id}-p`} onClick={() => setOpen((o) => !o)}>
          <span>{title}{meta && <small className="r2-muted"> · {meta}</small>}</span>
          <Chevron size={20} />
        </button>
      </h4>
      <div className="r2-acc-panel" id={`${id}-p`} role="region" aria-labelledby={`${id}-b`} inert={!open}>
        <div className="r2-acc-inner">{children}</div>
      </div>
    </div>
  );
}

export default function DefenceFamilies({ compact }: { compact?: boolean }) {
  const uid = useId();
  const [ready, setReady] = useState<Record<string, boolean>>({});
  const done = defence.checklist.filter((c) => ready[c.id]).length;
  if (compact)
    return (
      <section className="r2 r2-mod r2-df r2-df--compact" data-r2="DefenceFamilies" aria-labelledby={`${uid}-t`}>
        <div className="r2-df-in">
          <header className="r2-dfc-top">
            <div className="r2-dfc-intro">
              <p className="r2-eyebrow">Moving to Dehradun</p>
              <h3 className="r2-h3" id={`${uid}-t`}>{defence.title}</h3>
              <p className="r2-muted">{defence.lead}</p>
            </div>
            <a className="r2-btn r2-btn--ghost" href={telHref}><Phone size={18} /> {phoneDisplay}</a>
          </header>
          <ul className="r2-dfc-points">
            {defence.points.slice(0, 4).map((p) => (
              <li key={p.id}>
                <span className="r2-df-ico">{ICONS[p.id] ?? <Shield size={20} />}</span>
                <span><b>{p.title}</b><Tag status={p.status} /></span>
              </li>
            ))}
          </ul>
          <Acc id={`${uid}-ca`} title="Documents to bring" meta={`${done} of ${defence.checklist.length} ready`}>
            <ul className="r2-check">
              {defence.checklist.map((c) => (
                <li key={c.id}>
                  <label>
                    <input type="checkbox" checked={!!ready[c.id]} onChange={(e) => setReady((r) => ({ ...r, [c.id]: e.target.checked }))} />
                    <span className="r2-check-box" aria-hidden><Check size={14} /></span>
                    <span>{c.text} <Tag status={c.status} /></span>
                  </label>
                </li>
              ))}
            </ul>
          </Acc>
          <div id="defence-enquire" className="r2-df-form">
            <EnquiryForm kind={defence.cta.form} layout="inline" />
          </div>
        </div>
      </section>
    );
  return (
    <section className="r2 r2-mod r2-df" data-r2="DefenceFamilies" aria-labelledby={`${uid}-t`}>
      <div className="r2-df-in">
        <header className="r2-df-hero">
          <p className="r2-eyebrow">Moving to Dehradun</p>
          <h3 className="r2-h2" id={`${uid}-t`}>{defence.title}</h3>
          <p className="r2-df-lead">{defence.lead}</p>
          <div className="r2-actions">
            <a className="r2-btn" href="#defence-enquire">Request a call back</a>
            <a className="r2-btn r2-btn--ghost" href={telHref}><Phone size={18} /> {phoneDisplay}</a>
          </div>
        </header>

        <ul className="r2-df-points">
          {defence.points.map((p) => (
            <li key={p.id}>
              <span className="r2-df-ico">{ICONS[p.id] ?? <Shield size={22} />}</span>
              <h4 className="r2-h4">{p.title}</h4>
              <p className="r2-muted">{p.body}</p>
              <Tag status={p.status} />
            </li>
          ))}
        </ul>

        <div className="r2-df-cols">
          <div>
            <h4 className="r2-h4">Before you come</h4>
            <Acc id={`${uid}-a1`} title="Documents to bring" meta={`${done} of ${defence.checklist.length} ready`} defaultOpen>
              <ul className="r2-check">
                {defence.checklist.map((c) => (
                  <li key={c.id}>
                    <label>
                      <input type="checkbox" checked={!!ready[c.id]} onChange={(e) => setReady((r) => ({ ...r, [c.id]: e.target.checked }))} />
                      <span className="r2-check-box" aria-hidden><Check size={14} /></span>
                      <span>{c.text} <Tag status={c.status} /></span>
                    </label>
                  </li>
                ))}
              </ul>
            </Acc>
            <Acc id={`${uid}-a2`} title="Coming from another board">
              <p className="r2-muted">Greenwood follows the CISCE curriculum: the ICSE examination in Class X and the ISC in Class XII. Placement depends on the last class passed and the transfer certificate, and for Class I and above a written assessment in English and Mathematics with no prescribed syllabus.</p>
            </Acc>
          </div>
          <div>
            <h4 className="r2-h4">Joining in the middle of the session</h4>
            <ol className="r2-steps">
              {STEPS.map((s, i) => (
                <li key={s.t}>
                  <span className="r2-steps-n">{i + 1}</span>
                  <span><b>{s.t}</b><span className="r2-muted">{s.b}</span><Tag status={s.s} /></span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div id="defence-enquire" className="r2-df-form">
          <h4 className="r2-h4">{defence.cta.label}</h4>
          <EnquiryForm kind={defence.cta.form} />
        </div>
      </div>
    </section>
  );
}
