"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { useHomework } from "./Homework";
import { FOCUS_EVENT } from "./FocusTimer";
import { subjectStyle } from "./subjects";

export type PaletteLink = { label: string; hint: string; href: string };
export type Cmd = { id: string; group: string; label: string; hint?: string; subject?: string; run: () => void };

const noop = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

export function jump(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  // a tile below the fold is still hidden until its reveal runs, so keep trying for a moment
  const t0 = performance.now();
  const tryFocus = () => {
    el.focus({ preventScroll: true });
    if (document.activeElement !== el && performance.now() - t0 < 2000) requestAnimationFrame(tryFocus);
  };
  tryFocus();
  el.classList.remove("is-flash");
  void el.offsetWidth;
  el.classList.add("is-flash");
}

/**
 * ⌘K / Ctrl+K command palette for the student dashboard: jump to a tile, open a real document, tick homework,
 * start a focus block. The shell (CommandPalette) is shared with the teacher portal.
 */
export default function Palette({ tiles, links, home, extra = [] }: { tiles: { id: string; label: string }[]; links: PaletteLink[]; home: string; extra?: Cmd[] }) {
  const router = useRouter();
  const { items, done, toggle } = useHomework();
  const cmds = useMemo<Cmd[]>(
    () => [
      ...tiles.map((t) => ({ id: `go-${t.id}`, group: "Go to", label: t.label, run: () => jump(t.id) })),
      { id: "home", group: "Go to", label: "School website home", run: () => router.push(home) },
      ...extra,
      ...items.map((h) => ({
        id: `hw-${h.id}`,
        group: "Homework",
        label: `${done[h.id] ? "Untick" : "Tick"}: ${h.title}`,
        hint: h.subject,
        subject: h.subject,
        run: () => toggle(h.id),
      })),
      {
        id: "focus",
        group: "Study",
        label: "Start a 25-minute focus block",
        run: () => {
          window.dispatchEvent(new Event(FOCUS_EVENT));
          jump("sx-focus");
        },
      },
      ...links.map((l) => ({ id: `open-${l.href}`, group: "Open", label: l.label, hint: l.hint, run: () => window.open(l.href, "_blank", "noopener,noreferrer") })),
    ],
    [tiles, items, done, toggle, links, home, router, extra],
  );
  return <CommandPalette cmds={cmds} placeholder="Search tiles, documents, homework…" />;
}

/** The palette shell: a native <dialog> (focus trap and Esc for free) with a combobox + listbox. */
export function CommandPalette({ cmds, placeholder, buttonLabel = "Jump to anything" }: { cmds: Cmd[]; placeholder: string; buttonLabel?: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const mac = useSyncExternalStore(noop, isMac, () => true);
  const lid = useId();

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = cmds.filter((c) => words.every((w) => `${c.group} ${c.label} ${c.hint ?? ""}`.toLowerCase().includes(w)));
  const active = Math.min(sel, Math.max(0, shown.length - 1));

  const open = useCallback(() => {
    setQ("");
    setSel(0);
    dlg.current?.showModal();
    input.current?.focus();
  }, []);
  function run(c: Cmd | undefined) {
    if (!c) return;
    dlg.current?.close();
    // after the dialog has handed focus back, so a jump can move focus to its tile
    requestAnimationFrame(() => c.run());
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dlg.current?.open) dlg.current.close();
        else open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    document.getElementById(`${lid}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, lid]);

  return (
    <>
      <button type="button" className="sx-k" onClick={open} aria-haspopup="dialog">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m16 16 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="sx-k__l">{buttonLabel}</span>
        <kbd className="sx-k__kbd">{mac ? "⌘" : "Ctrl"} K</kbd>
      </button>

      <dialog ref={dlg} className="sx-pal" aria-label="Command palette" onClick={(e) => e.target === e.currentTarget && dlg.current?.close()}>
        <div className="sx-pal__box">
          <div className="sx-pal__in">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
              <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m16 16 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              ref={input}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={`${lid}-list`}
              aria-activedescendant={shown.length ? `${lid}-${active}` : undefined}
              aria-autocomplete="list"
              aria-label="Search the portal"
              placeholder={placeholder}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSel(0);
              }}
              onKeyDown={(e) => {
                const n = Math.max(1, shown.length);
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setSel((active + 1) % n);
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setSel((active - 1 + n) % n);
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  run(shown[active]);
                }
              }}
            />
            <kbd className="sx-k__kbd">Esc</kbd>
          </div>
          <ul id={`${lid}-list`} role="listbox" className="sx-pal__list" aria-label="Results">
            {shown.map((c, i) => {
              const head = i === 0 || shown[i - 1].group !== c.group;
              return (
                <li
                  key={c.id}
                  id={`${lid}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className={clsx("sx-pal__opt", i === active && "is-on", head && "has-head")}
                  data-group={c.group}
                  onPointerMove={() => i !== active && setSel(i)}
                  onClick={() => run(c)}
                  style={c.subject ? subjectStyle(c.subject) : undefined}
                >
                  {c.subject && <span className="sx-dot" aria-hidden />}
                  <span className="sx-pal__label">{c.label}</span>
                  {c.hint && <span className="sx-pal__hint">{c.hint}</span>}
                </li>
              );
            })}
            {!shown.length && <li className="sx-pal__empty">Nothing matches &ldquo;{q}&rdquo;.</li>}
          </ul>
          <p className="sx-pal__foot" aria-hidden>
            <span>
              <kbd>↑</kbd> <kbd>↓</kbd> move
            </span>
            <span>
              <kbd>↵</kbd> run
            </span>
            <span>
              <kbd>esc</kbd> close
            </span>
          </p>
        </div>
      </dialog>
    </>
  );
}
