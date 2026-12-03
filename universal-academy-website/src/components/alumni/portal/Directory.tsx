"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useDeferredValue, useMemo, useState } from "react";
import type { Alumnus } from "@/content/alumni";
import { spanStyle } from "@/lib/alumni/util";
import Icon from "../icons";
import { PersonCard } from "./ui";

/**
 * Searchable alumni directory. Only people who chose "List me in the directory" arrive here (filtered on the
 * server); contact details inside each card follow that person's privacy toggles. Cards re-flow with FLIP.
 */
type Opt = { value: string; label: string };

export default function Directory({ people, viewerId, hidden, batches, professions, cities, industries, initialBatch }: { people: Alumnus[]; viewerId: string; hidden: number; batches: number[]; professions: string[]; cities: Opt[]; industries: string[]; initialBatch?: string }) {
  const [q, setQ] = useState("");
  const [batch, setBatch] = useState(initialBatch ?? "");
  const [profession, setProfession] = useState("");
  const [city, setCity] = useState("");
  const [industry, setIndustry] = useState("");
  const [mentorsOnly, setMentorsOnly] = useState(false);
  const query = useDeferredValue(q.trim().toLowerCase());
  const reduce = useReducedMotion();

  const list = useMemo(
    () =>
      people.filter(
        (a) =>
          (!query || [a.name, a.title, a.organisation, a.profession].join(" ").toLowerCase().includes(query)) &&
          (!batch || a.batch === Number(batch)) &&
          (!profession || a.profession === profession) &&
          (!city || (a.city === city && a.privacy.showCity)) &&
          (!industry || a.industry === industry) &&
          (!mentorsOnly || a.mentor),
      ),
    [people, query, batch, profession, city, industry, mentorsOnly],
  );

  const active = [batch, profession, city, industry].filter(Boolean).length + (mentorsOnly ? 1 : 0) + (query ? 1 : 0);
  const clear = () => {
    setQ("");
    setBatch("");
    setProfession("");
    setCity("");
    setIndustry("");
    setMentorsOnly(false);
  };

  return (
    <div className="al-dir">
      <form className="al-filters al-glass" role="search" aria-label="Filter the directory" onSubmit={(e) => e.preventDefault()}>
        <div className="al-search">
          <Icon name="search" size={18} />
          <label htmlFor="dir-q" className="sr-only">
            Search by name, role or organisation
          </label>
          <input id="dir-q" type="search" placeholder="Search name, role or organisation" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        </div>
        <div className="al-filters__row">
          <Select id="dir-batch" label="Batch" value={batch} onChange={setBatch} options={batches.map((b) => ({ value: String(b), label: `Class of ${b}` }))} />
          <Select id="dir-prof" label="Profession" value={profession} onChange={setProfession} options={professions.map((p) => ({ value: p, label: p }))} />
          <Select id="dir-city" label="Location" value={city} onChange={setCity} options={cities} />
          <Select id="dir-ind" label="Industry" value={industry} onChange={setIndustry} options={industries.map((p) => ({ value: p, label: p }))} />
        </div>
        <div className="al-filters__foot">
          <label className="al-chip al-chip--solo">
            <input type="checkbox" checked={mentorsOnly} onChange={(e) => setMentorsOnly(e.target.checked)} />
            <span>Open to mentoring</span>
          </label>
          <p className="al-mono al-dim" aria-live="polite" role="status">
            Showing {list.length} of {people.length} listed alumni
          </p>
          {active > 0 && (
            <button type="button" className="al-link" onClick={clear}>
              Clear {active} {active === 1 ? "filter" : "filters"}
            </button>
          )}
        </div>
      </form>

      <div className="al-gridwrap">
        <motion.ul className="al-grid" layout={!reduce}>
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((a, i) => (
              <motion.li
                key={a.id}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
                transition={{ type: "spring", stiffness: 420, damping: 38, mass: 0.8 }}
                style={spanStyle(i, list.length, [1, 2, 3, 4])}
                className="al-dir__item"
              >
                <PersonCard a={a} viewerId={viewerId} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      </div>
      {list.length === 0 && (
        <div className="al-empty al-glass">
          <p>No one matches those filters.</p>
          <button type="button" className="al-btn al-btn--ghost al-btn--sm" onClick={clear}>
            Clear filters
          </button>
        </div>
      )}
      <p className="al-note">
        <Icon name="lock" size={14} /> {hidden} {hidden === 1 ? "member has" : "members have"} chosen not to appear in the directory. Contact details show only when a member allows it.
      </p>
    </div>
  );
}

function Select({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (v: string) => void; options: Opt[] }) {
  return (
    <div className="al-field al-field--compact">
      <label htmlFor={id} className="al-field__label">
        {label}
      </label>
      <select id={id} className="al-input al-select" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
