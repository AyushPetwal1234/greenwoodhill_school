"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import clsx from "clsx";
import Avatar from "../Avatar";
import Icon, { type IconName } from "../icons";

export type PaletteItem = { group: "Go to" | "People" | "Batches" | "Events" | "Jobs"; label: string; sub?: string; href: string; icon?: IconName; personId?: string };

const OPEN_EVENT = "al:palette";
const GROUP_ORDER: PaletteItem["group"][] = ["Go to", "People", "Batches", "Events", "Jobs"];

/** Opens the palette from anywhere (the hero button, the sidebar, the mobile header). */
export function PaletteButton({ className, children, label = "Search the network" }: { className?: string; children?: React.ReactNode; label?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} aria-haspopup="dialog" aria-label={children ? undefined : label}>
      {children ?? <Icon name="search" size={18} />}
    </button>
  );
}

const noop = () => () => {};
/** "⌘K" on Apple devices, "Ctrl K" elsewhere. The server renders "⌘K" and the client corrects it after hydration. */
export function KeyHint() {
  const k = useSyncExternalStore(
    noop,
    () => (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K"),
    () => "⌘K",
  );
  return <kbd className="al-kbd">{k}</kbd>;
}

function score(item: PaletteItem, words: string[]): number {
  const hay = `${item.label} ${item.sub ?? ""}`.toLowerCase();
  const phrase = words.join(" ");
  const label = item.label.toLowerCase();
  // A label that starts with (or contains) the whole query beats a match in the subtitle.
  let s = label.startsWith(phrase) ? 8 : label.includes(phrase) ? 4 : 0;
  for (const w of words) {
    const i = hay.indexOf(w);
    if (i < 0) return -1;
    s += i === 0 ? 3 : hay[i - 1] === " " || hay[i - 1] === "’" ? 2 : 1;
  }
  return s;
}

/**
 * ⌘K / Ctrl+K command palette for the portal: jump to a page, a person, a batch, an event or a job.
 * A native <dialog> (focus trap, Esc, inert background) with the ARIA combobox + listbox pattern.
 * Only listed alumni are in the index (built on the server in the portal layout).
 */
export default function Palette({ items }: { items: PaletteItem[] }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const uid = useId();

  useEffect(() => {
    const open = () => {
      const d = ref.current;
      if (!d || d.open) return;
      setQ("");
      setActive(0);
      d.showModal();
      input.current?.focus();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (ref.current?.open) ref.current.close();
        else open();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, open);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, open);
    };
  }, []);

  const results = useMemo(() => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!words.length) {
      // Empty query: the sections, your batch, and what's next.
      return [...items.filter((i) => i.group === "Go to"), ...items.filter((i) => i.group === "Events").slice(0, 2), ...items.filter((i) => i.group === "Batches").slice(0, 3)];
    }
    const scored = items.map((it) => ({ it, s: score(it, words) })).filter((x) => x.s >= 0);
    // Groups are ordered by their best match (ties keep the default order), results by score within a group.
    const best = (g: PaletteItem["group"]) => Math.max(-1, ...scored.filter((x) => x.it.group === g).map((x) => x.s));
    const groups = [...GROUP_ORDER].sort((a, b) => best(b) - best(a) || GROUP_ORDER.indexOf(a) - GROUP_ORDER.indexOf(b));
    return groups.flatMap((g) =>
      scored
        .filter((x) => x.it.group === g)
        .sort((a, b) => b.s - a.s)
        .slice(0, g === "People" ? 7 : 5)
        .map((x) => x.it),
    );
  }, [q, items]);

  const go = (it: PaletteItem | undefined) => {
    if (!it) return;
    ref.current?.close();
    router.push(it.href);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (results.length ? (a + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (results.length ? (a - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    }
  };

  useEffect(() => {
    document.getElementById(`${uid}-o${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, uid]);

  return (
    <dialog
      ref={ref}
      className="al-pal"
      aria-label="Search the alumni network"
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className="al-pal__box">
        <div className="al-pal__field">
          <Icon name="search" size={19} />
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKey}
            placeholder="Search people, batches, events, jobs…"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${uid}-list`}
            aria-activedescendant={results.length ? `${uid}-o${active}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="al-kbd">Esc</kbd>
        </div>
        <ul className="al-pal__list" id={`${uid}-list`} role="listbox" aria-label="Results">
          {results.map((it, i) => {
            const head = i === 0 || results[i - 1].group !== it.group ? it.group : null;
            return (
              <li key={`${it.group}-${it.href}-${i}`} role="none">
                {head && (
                  <span className="al-pal__group" aria-hidden>
                    {head}
                  </span>
                )}
                <div
                  id={`${uid}-o${i}`}
                  role="option"
                  aria-selected={i === active}
                  className={clsx("al-pal__opt", i === active && "is-on")}
                  onMouseMove={() => setActive(i)}
                  onClick={() => go(it)}
                >
                  <span className="al-pal__ic">{it.personId ? <Avatar id={it.personId} name={it.label} size={30} /> : <Icon name={it.icon ?? "arrow"} size={17} />}</span>
                  <span className="al-pal__txt">
                    <b>{it.label}</b>
                    {it.sub && <small>{it.sub}</small>}
                  </span>
                  <span className="sr-only">{it.group === "Go to" ? "" : `, ${it.group}`}</span>
                  <Icon name="enter" size={15} className="al-pal__enter" />
                </div>
              </li>
            );
          })}
          {results.length === 0 && <li className="al-pal__empty">No matches for “{q}”. Try a first name, a city, a year like 2016, or a company.</li>}
        </ul>
        <p className="al-pal__foot al-mono">
          <span>
            <kbd className="al-kbd">↑</kbd>
            <kbd className="al-kbd">↓</kbd> to move
          </span>
          <span>
            <kbd className="al-kbd">↵</kbd> to open
          </span>
          <span className="al-pal__live" role="status" aria-live="polite">
            {q ? `${results.length} result${results.length === 1 ? "" : "s"}` : ""}
          </span>
        </p>
      </div>
    </dialog>
  );
}
