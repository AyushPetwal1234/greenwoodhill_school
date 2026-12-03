"use client";

import { Fragment, useId, useMemo, useState, type ReactNode } from "react";
import { disclosure as staticDisclosure, disclosureMeta as staticMeta, type DisclosureRow, type DisclosureSection } from "@/content/r2/disclosure";
import Tag from "./Tag";
import { Arrow, Chevron, Doc, Print, Search } from "./icons";
import { useWidth } from "./hooks";
import "./r2.css";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function mark(text: string, q: string): ReactNode {
  if (!q) return text;
  const parts = text.split(new RegExp(`(${esc(q)})`, "ig"));
  return parts.map((p, i) => (p.toLowerCase() === q.toLowerCase() ? <mark key={i}>{p}</mark> : <Fragment key={i}>{p}</Fragment>));
}

/** `sections` and `meta` are optional and default to the static disclosure. The CMS passes the live rows (see DisclosureLive). */
type Meta = typeof staticMeta;

function Row({ row, q }: { row: DisclosureRow; q: string }) {
  const isDoc = !!row.sourceFile && !row.file && /on file|certificate on file/i.test(row.value);
  const isUrl = /^https?:\/\//.test(row.value);
  let val: ReactNode;
  const plain = row.value && !/on file/i.test(row.value);
  if (row.file) val = <>{plain && <>{mark(row.value, q)} </>}<a className="r2-link" href={row.file} target="_blank" rel="noopener noreferrer"><Doc size={16} /> View document <Arrow size={14} /></a></>;
  else if (!row.value) val = <span className="r2-muted r2-quiet">Not yet supplied</span>;
  else if (isUrl) val = <a className="r2-link" href={row.value} target="_blank" rel="noopener noreferrer">Watch the inspection video <Arrow size={14} /></a>;
  else val = <>{mark(row.value, q)}</>;
  return (
    <div className="r2-dr">
      <dt>{mark(row.label, q)}</dt>
      <dd>
        {val}
        {isDoc && <span className="r2-muted r2-quiet r2-dr-doc"> · document to be uploaded</span>}
        {(row.status !== "real" || !row.value) && <Tag status="to-confirm" />}
      </dd>
    </div>
  );
}

export default function DisclosureTable({ sections: disclosure = staticDisclosure, meta: disclosureMeta = staticMeta }: { sections?: DisclosureSection[]; meta?: Meta }) {
  const uid = useId();
  const [ref, width] = useWidth<HTMLDivElement>();
  const tabsMode = width >= 700;
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<string>("A");
  const [open, setOpen] = useState<Record<string, boolean>>({ A: true });

  const needle = q.trim();
  const filtered = useMemo(
    () =>
      disclosure.map((s) => ({
        ...s,
        rows: needle ? s.rows.filter((r) => `${r.label} ${r.value}`.toLowerCase().includes(needle.toLowerCase())) : s.rows,
      })),
    [needle, disclosure],
  );
  const total = filtered.reduce((n, s) => n + s.rows.length, 0);

  // When filtering, show the first section that has matches if the chosen one has none.
  const firstHit = filtered.find((s) => s.rows.length)?.id;
  const activeTab = needle && !filtered.find((s) => s.id === tab)?.rows.length && firstHit ? firstHit : tab;

  const print = () => {
    const b = document.body;
    b.setAttribute("data-r2-print", "");
    const done = () => {
      b.removeAttribute("data-r2-print");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  };

  const panel = (s: (typeof filtered)[number], show: boolean) => (
    <div key={s.id} className="r2-disc-panel" id={`${uid}-p-${s.id}`} role={tabsMode ? "tabpanel" : "region"} aria-labelledby={`${uid}-h-${s.id}`} hidden={!show} data-sec={s.id}>
      <p className="r2-disc-print-h">{s.id}. {s.title}</p>
      {s.rows.length ? (
        <dl className="r2-dtable">
          {s.rows.map((r) => <Row key={r.id} row={r} q={needle} />)}
        </dl>
      ) : (
        <p className="r2-muted r2-quiet">No rows match “{needle}” in this section.</p>
      )}
    </div>
  );

  return (
    <section className="r2 r2-mod r2-disc" data-r2="DisclosureTable" aria-labelledby={`${uid}-t`}>
      <div className="r2-disc-in" ref={ref}>
        <header className="r2-head">
          <p className="r2-eyebrow">{disclosureMeta.format}</p>
          <h3 className="r2-h3" id={`${uid}-t`}>School information</h3>
          <p className="r2-muted">
            CISCE affiliation: <b>{disclosureMeta.affiliationValidTo.value}</b>. {disclosureMeta.affiliationValidTo.note}
          </p>
        </header>

        <div className="r2-disc-tools">
          <div className="r2-input-wrap">
            <Search size={20} />
            <label className="r2-sr" htmlFor={`${uid}-f`}>Filter the school information</label>
            <input id={`${uid}-f`} type="search" placeholder="Filter, e.g. fee, lab, bus" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          </div>
          <button type="button" className="r2-btn r2-btn--ghost" onClick={print}><Print size={18} /> Print</button>
        </div>
        <p className="r2-muted r2-disc-meta" aria-live="polite">
          {needle ? `${total} row${total === 1 ? "" : "s"} match.` : ""} Last updated {disclosureMeta.lastUpdated.value} <Tag status={disclosureMeta.lastUpdated.status} />
        </p>

        {tabsMode ? (
          <div className="r2-disc-tabs" role="tablist" aria-label="School information sections">
            {filtered.map((s) => (
              <button key={s.id} type="button" role="tab" id={`${uid}-h-${s.id}`} aria-selected={activeTab === s.id} aria-controls={`${uid}-p-${s.id}`} tabIndex={activeTab === s.id ? 0 : -1} onClick={() => setTab(s.id)}
                onKeyDown={(e) => {
                  const i = filtered.findIndex((x) => x.id === s.id);
                  const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
                  if (n === null) return;
                  e.preventDefault();
                  const t = filtered[(n + filtered.length) % filtered.length];
                  setTab(t.id);
                  document.getElementById(`${uid}-h-${t.id}`)?.focus();
                }}>
                <b>{s.id}</b> {s.title}
                {needle && <span className="r2-disc-count">{s.rows.length}</span>}
              </button>
            ))}
          </div>
        ) : null}

        {tabsMode ? (
          filtered.map((s) => panel(s, activeTab === s.id))
        ) : (
          filtered.map((s) => {
            const isOpen = needle ? s.rows.length > 0 : !!open[s.id];
            return (
              <div key={s.id} className="r2-acc" data-open={isOpen ? "" : undefined}>
                <h4>
                  <button type="button" id={`${uid}-h-${s.id}`} aria-expanded={isOpen} aria-controls={`${uid}-p-${s.id}`} onClick={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))}>
                    <span><b className="r2-disc-letter">{s.id}</b> {s.title}{needle && <span className="r2-disc-count">{s.rows.length}</span>}</span>
                    <Chevron size={20} />
                  </button>
                </h4>
                <div className="r2-acc-panel" inert={!isOpen}>
                  <div className="r2-acc-inner">{panel(s, true)}</div>
                </div>
              </div>
            );
          })
        )}
        <p className="r2-fine r2-muted">{disclosureMeta.note}</p>
      </div>
    </section>
  );
}
