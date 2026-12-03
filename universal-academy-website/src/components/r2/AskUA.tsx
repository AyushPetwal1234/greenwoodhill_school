"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { faqs, searchFaqs, type Faq } from "@/content/r2/admissions";
import { phoneDisplay, telHref, waHref } from "@/content/r2/contact";
import { conceptFromPath } from "@/lib/concept";
import Tag from "./Tag";
import { Chat, Chevron, Close, Pencil, Phone, Search, Sparkle } from "./icons";
import "./r2.css";

const SUGGEST: { label: string; q: string }[] = [
  { label: "Timings", q: "timings" },
  { label: "Fees", q: "fees" },
  { label: "Bus", q: "bus" },
  { label: "Age for Playgroup", q: "age playgroup" },
  { label: "Documents", q: "documents" },
  { label: "Visit the campus", q: "visit" },
  { label: "Transfer certificate", q: "transfer certificate" },
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function hi(text: string, words: string[]): ReactNode {
  if (!words.length) return text;
  const re = new RegExp(`(${words.map(esc).join("|")})`, "ig");
  return text.split(re).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : <Fragment key={i}>{p}</Fragment>));
}

/* ------------------------------------------------------------------
 * "Ask Greenwood". The export keeps its old name (AskUA) so the pages that import it do not change.
 * ANSWER SOURCE. Everything the "bar" shows comes from this one function.
 * Today it searches the written FAQs in content/r2/admissions.ts (no AI, no network).
 * To use an assistant later: replace `localSource` with a function that calls your endpoint and returns the same
 * shape ({ best, others }), keep `answerSource` as the only thing the component reads, and make the call async
 * (hold the result in state). Do not label the bar as AI in the UI until that endpoint exists.
 * ------------------------------------------------------------------ */
export type AskAnswer = { best: Faq | null; others: Faq[] };
type AnswerSource = (query: string) => AskAnswer;
const localSource: AnswerSource = (query) => {
  const hits = searchFaqs(query);
  return { best: hits[0] ?? null, others: hits.slice(1, 3) };
};
const answerSource: AnswerSource = localSource;

const BAR_CHIPS = SUGGEST.slice(0, 5);

function AskBar({ enquireHref }: { enquireHref?: string }) {
  const uid = useId();
  const path = usePathname();
  const concept = conceptFromPath(path ?? "");
  const href = enquireHref ?? (concept ? `/${concept}/admissions#enquire` : "#enquire");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const words = useMemo(() => q.toLowerCase().split(/[^a-z0-9₹]+/).filter((w) => w.length > 1), [q]);
  const ans = useMemo(() => (words.length ? answerSource(q) : { best: null, others: [] }), [q, words.length]);
  const shown = (pick ? faqs.find((f) => f.id === pick) : null) ?? ans.best;
  const showPanel = open && words.length > 0;

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const ask = (text: string) => {
    setQ(text);
    setPick(null);
    setOpen(true);
  };

  return (
    <section className="r2 r2-mod r2-askbar" data-r2="AskUA" aria-label="Ask Greenwood about the school" ref={root}>
      <div
        className="r2-askbar-in"
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            setOpen(false);
            input.current?.focus();
          }
        }}
      >
        <div className="r2-askbar-field">
          <Sparkle size={20} />
          <label className="r2-sr" htmlFor={`${uid}-q`}>Ask about fees, bus, admissions</label>
          <input
            id={`${uid}-q`}
            ref={input}
            type="search"
            value={q}
            placeholder="Ask about fees, bus, admissions…"
            autoComplete="off"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showPanel}
            aria-controls={`${uid}-panel`}
            onChange={(e) => {
              setQ(e.target.value);
              setPick(null);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
          />
        </div>
        <div className="r2-askbar-chips" role="group" aria-label="Suggested questions">
          {BAR_CHIPS.map((s) => (
            <button key={s.label} type="button" className="r2-pill" aria-pressed={q.toLowerCase() === s.q} onClick={() => ask(s.q)}>{s.label}</button>
          ))}
        </div>
      </div>

      {showPanel && (
        <div className="r2-askbar-panel" id={`${uid}-panel`} role="region" aria-label="Answer" aria-live="polite">
          <button type="button" className="r2-askbar-x" aria-label="Close answer" onClick={() => { setOpen(false); input.current?.focus(); }}><Close size={18} /></button>
          {shown ? (
            <div className="r2-askbar-ans">
              <p className="r2-eyebrow">Best match</p>
              <h4 className="r2-h4">{hi(shown.q, words)}</h4>
              <p>{hi(shown.a, words)} <Tag status={shown.status} /></p>
              {ans.others.length > 0 && (
                <p className="r2-askbar-more">
                  <span className="r2-muted">Also:</span>
                  {ans.others.filter((o) => o.id !== shown.id).map((o) => (
                    <button key={o.id} type="button" className="r2-link" onClick={() => setPick(o.id)}>{o.q}</button>
                  ))}
                </p>
              )}
            </div>
          ) : (
            <div className="r2-askbar-ans">
              <h4 className="r2-h4">We do not have that written down yet</h4>
              <p className="r2-muted">The office is happy to answer it directly.</p>
            </div>
          )}
          <div className="r2-askbar-foot">
            <span className="r2-muted">Still stuck?</span>
            <a className="r2-btn r2-btn--ghost r2-btn--sm" href={telHref}><Phone size={16} /> Call</a>
            <a className="r2-btn r2-btn--ghost r2-btn--sm" href={waHref("Hello, I have a question about admissions.")} target="_blank" rel="noopener noreferrer"><Chat size={16} /> WhatsApp</a>
            {href.startsWith("/") ? <Link className="r2-btn r2-btn--sm" href={href}><Pencil size={16} /> Enquire</Link> : <a className="r2-btn r2-btn--sm" href={href}><Pencil size={16} /> Enquire</a>}
          </div>
        </div>
      )}
    </section>
  );
}

export default function AskUA({ enquireHref, variant = "full" }: { enquireHref?: string; variant?: "full" | "bar" }) {
  return variant === "bar" ? <AskBar enquireHref={enquireHref} /> : <AskFull enquireHref={enquireHref} />;
}

function AskFull({ enquireHref }: { enquireHref?: string }) {
  const uid = useId();
  const path = usePathname();
  const concept = conceptFromPath(path ?? "");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const words = useMemo(() => q.toLowerCase().split(/[^a-z0-9₹]+/).filter((w) => w.length > 1), [q]);
  const hits = useMemo(() => (words.length ? searchFaqs(q) : faqs.slice(0, 6)), [q, words.length]);
  const best = words.length ? hits[0]?.id : null;
  const openId = picked ?? best ?? null;
  const href = enquireHref ?? (concept ? `/${concept}/admissions#enquire` : "#enquire");

  return (
    <section className="r2 r2-mod r2-ask" data-r2="AskUA" aria-labelledby={`${uid}-t`}>
      <div className="r2-ask-in">
        <header className="r2-head">
          <p className="r2-eyebrow">Quick answers</p>
          <h3 className="r2-h3" id={`${uid}-t`}>Ask Greenwood</h3>
          <p className="r2-muted">Search what parents ask most. These are written answers from the school office, not a chatbot.</p>
        </header>

        <div className="r2-input-wrap">
          <Search size={20} />
          <label className="r2-sr" htmlFor={`${uid}-q`}>Search the questions</label>
          <input id={`${uid}-q`} type="search" value={q} onChange={(e) => { setQ(e.target.value); setPicked(null); }} placeholder="Try: fees, bus, documents…" autoComplete="off" />
        </div>
        <div className="r2-chips" role="group" aria-label="Suggested searches">
          {SUGGEST.map((s) => (
            <button key={s.label} type="button" className="r2-pill" aria-pressed={q.toLowerCase() === s.q} onClick={() => { setQ(s.q); setPicked(null); }}>{s.label}</button>
          ))}
        </div>

        <p className="r2-muted r2-ask-count" aria-live="polite">
          {words.length ? (hits.length ? `${hits.length} answer${hits.length === 1 ? "" : "s"}` : "No answer found") : "Popular questions"}
        </p>

        {hits.length > 0 ? (
          <ul className="r2-ask-list">
            {hits.slice(0, 8).map((f) => {
              const open = openId === f.id;
              return (
                <li key={f.id} className="r2-acc" data-open={open ? "" : undefined} data-best={f.id === best ? "" : undefined}>
                  <h4>
                    <button type="button" id={`${uid}-b-${f.id}`} aria-expanded={open} aria-controls={`${uid}-p-${f.id}`} onClick={() => setPicked(open ? "" : f.id)}>
                      <span>{hi(f.q, words)}</span>
                      <Chevron size={20} />
                    </button>
                  </h4>
                  <div className="r2-acc-panel" id={`${uid}-p-${f.id}`} role="region" aria-labelledby={`${uid}-b-${f.id}`} inert={!open}>
                    <div className="r2-acc-inner">
                      <p>{hi(f.a, words)}</p>
                      <Tag status={f.status} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="r2-ask-none">
            <p><b>We do not have that written down yet.</b></p>
            <p className="r2-muted">The office is happy to answer it directly.</p>
          </div>
        )}

        <div className="r2-ask-foot">
          <p><b>Still stuck?</b> <span className="r2-muted">A person will help.</span></p>
          <div className="r2-actions">
            <a className="r2-btn r2-btn--ghost" href={telHref}><Phone size={18} /> Call</a>
            <a className="r2-btn r2-btn--ghost" href={waHref("Hello, I have a question about admissions.")} target="_blank" rel="noopener noreferrer"><Chat size={18} /> WhatsApp</a>
            {href.startsWith("/") ? <Link className="r2-btn" href={href}><Pencil size={18} /> Enquire</Link> : <a className="r2-btn" href={href}><Pencil size={18} /> Enquire</a>}
          </div>
          <p className="r2-fine r2-muted">{phoneDisplay}</p>
        </div>
      </div>
    </section>
  );
}
