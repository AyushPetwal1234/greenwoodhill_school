"use client";

import { useEffect, useRef, useState } from "react";
import "./cursor.css";

/**
 * One cursor engine for all three directions; each direction skins it in its own *-fx.css.
 *
 * Markup hooks (no wiring needed in components):
 *  - data-cursor="View"     → label mode with that text (any element)
 *  - data-cursor=""         → plain hover ring, no label
 *  - data-cursor-hide       → hide the custom cursor (3D canvas drag, maps…)
 *  - links / buttons        → "link" mode
 *  - img / video / picture  → "media" mode (no label unless data-cursor is set)
 *  - inputs, textareas      → native caret, custom cursor hidden
 *
 * Props:
 *  - magnetic: selector for elements that lean toward the pointer and that the ring wraps around
 *  - spot:     selector for elements that get --mx/--my (px) and --px/--py (−0.5…0.5) while hovered,
 *              for CSS spotlights and tilts. Magnetic elements get the same variables.
 *  - labels:   { selector: "Label" } — same as data-cursor, without touching component markup.
 *
 * Only runs with a fine pointer and no reduced-motion preference; otherwise renders nothing.
 */
type Skin = "a" | "b" | "c";

const LINK = "a[href], button, select, summary, label[for], [role='button'], [role='slider'], [role='tab']";
const TEXT = "input:not([type='range']):not([type='checkbox']):not([type='radio']):not([type='button']):not([type='submit']), textarea, [contenteditable='true']";
const MEDIA = "img, video, picture, canvas";

const NO_LABELS: Record<string, string> = {};

export default function Cursor({
  skin,
  magnetic = "",
  spot = "",
  labels = NO_LABELS,
}: {
  skin: Skin;
  magnetic?: string;
  spot?: string;
  labels?: Record<string, string>;
}) {
  const [on, setOn] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!on) return;
    const el = root.current!;
    const r = ring.current!;
    const d = dot.current!;
    const lab = label.current!;
    const html = document.documentElement;
    html.classList.add("ux-cur");

    let px = -100, py = -100; // pointer
    let rx = -100, ry = -100; // ring centre
    let rw = 0, rh = 0; // ring size override when wrapping a magnetic element (0 = CSS size)
    let vx = 0, vy = 0;
    let seen = false;
    let mode = "";
    let text = "";
    let stick: HTMLElement | null = null;
    let spotEl: HTMLElement | null = null;
    let raf = 0;
    let last = performance.now();
    let dirty = false; // re-hit-test after scroll
    const labelSel = Object.entries(labels);

    /** Nearest element carrying a label: data-cursor or a `labels` selector. */
    const labelled = (t: Element): [HTMLElement, string] | null => {
      let best: [HTMLElement, string] | null = null;
      const tagged = t.closest<HTMLElement>("[data-cursor]");
      if (tagged) best = [tagged, tagged.dataset.cursor ?? ""];
      for (const [sel, txt] of labelSel) {
        const n = t.closest<HTMLElement>(sel);
        if (n && (!best || best[0].contains(n))) best = [n, txt];
      }
      return best;
    };

    const setMode = (m: string, t: string) => {
      if (m !== mode) {
        mode = m;
        el.dataset.mode = m;
      }
      if (t !== text) {
        text = t;
        lab.textContent = t;
        // marquee/circular skins repeat the label; CSS reads it from here
        el.style.setProperty("--ux-label", JSON.stringify(t ? `${t} · ` : ""));
        el.dataset.label = t;
        if (skin === "a") {
          const tp = el.querySelector("textPath");
          if (tp) tp.textContent = t ? `${t} · `.repeat(Math.max(2, Math.round(26 / (t.length + 3)))).toUpperCase() : "";
        }
        if (skin === "b") {
          const tr = el.querySelector<HTMLElement>(".ux-cur__track");
          if (tr) tr.textContent = t ? `${t} • `.repeat(6) : "";
        }
      }
    };

    const release = (m: HTMLElement | null) => {
      if (!m) return;
      m.style.translate = "";
      m.classList.remove("ux-is-near");
      m.style.removeProperty("--mx");
      m.style.removeProperty("--my");
      m.style.removeProperty("--px");
      m.style.removeProperty("--py");
    };

    const vars = (n: HTMLElement, x: number, y: number) => {
      const b = n.getBoundingClientRect();
      const lx = x - b.left;
      const ly = y - b.top;
      n.style.setProperty("--mx", `${lx.toFixed(1)}px`);
      n.style.setProperty("--my", `${ly.toFixed(1)}px`);
      n.style.setProperty("--px", (lx / b.width - 0.5).toFixed(3));
      n.style.setProperty("--py", (ly / b.height - 0.5).toFixed(3));
      return b;
    };

    const hit = (t: Element | null, x: number, y: number) => {
      if (!t) return;
      if (t.closest(TEXT) || t.tagName === "IFRAME" || t.closest("[data-cursor-hide]")) {
        setMode("hide", "");
      } else {
        const tagged = labelled(t);
        const link = t.closest(LINK);
        // the nearest of tagged/link wins, so a button inside a tagged card stays a button
        if (tagged && (!link || !tagged[0].contains(link) || link === tagged[0])) {
          setMode(tagged[1] ? "label" : "link", tagged[1]);
        } else if (link) setMode("link", "");
        else if (t.closest(MEDIA) || (t as HTMLElement).dataset?.cursorMedia !== undefined) setMode("media", "");
        else setMode("", "");
      }

      // magnetic stick
      const m = magnetic ? t.closest<HTMLElement>(magnetic) : null;
      if (m !== stick) {
        release(stick);
        stick = m;
        if (m) m.classList.add("ux-is-near");
        el.dataset.stick = m ? "1" : "";
      }
      // spotlight vars
      const s = spot ? t.closest<HTMLElement>(spot) : null;
      if (s !== spotEl) {
        if (spotEl && spotEl !== stick) {
          spotEl.classList.remove("ux-is-near");
          spotEl.style.removeProperty("--mx");
          spotEl.style.removeProperty("--my");
          spotEl.style.removeProperty("--px");
          spotEl.style.removeProperty("--py");
        }
        spotEl = s;
        if (s) s.classList.add("ux-is-near");
      }
      if (spotEl) vars(spotEl, x, y);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      if (!seen) {
        seen = true;
        rx = px;
        ry = py;
        el.dataset.on = "1";
      }
      hit(e.target as Element, px, py);
    };
    const leave = () => {
      el.dataset.on = "0";
      seen = false;
      release(stick);
      stick = null;
    };
    const down = () => (el.dataset.down = "1");
    const up = () => (el.dataset.down = "");
    const scroll = () => (dirty = true);

    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 16.667;
      last = now;
      if (dirty && seen) {
        dirty = false;
        hit(document.elementFromPoint(px, py), px, py);
      }
      let tx = px, ty = py;
      rw = 0;
      rh = 0;
      if (stick) {
        const b = vars(stick, px, py);
        const cx = b.left + b.width / 2;
        const cy = b.top + b.height / 2;
        // lean toward the pointer, then wrap the ring around the (moved) element
        const mxv = (px - cx) * 0.22;
        const myv = (py - cy) * 0.3;
        stick.style.translate = `${mxv.toFixed(1)}px ${myv.toFixed(1)}px`;
        if (mode === "label") {
          // a labelled element keeps its round label disc; it only leans
          tx = px;
          ty = py;
        } else {
          tx = cx + mxv * 1.25;
          ty = cy + myv * 1.25;
          rw = b.width + 14;
          rh = b.height + 14;
        }
      }
      const k = 1 - Math.pow(1 - (stick ? 0.22 : 0.16), dt);
      const nx = rx + (tx - rx) * k;
      const ny = ry + (ty - ry) * k;
      vx = vx * 0.7 + (nx - rx) * 0.3;
      vy = vy * 0.7 + (ny - ry) * 0.3;
      rx = nx;
      ry = ny;
      const speed = Math.min(1, Math.hypot(vx, vy) / 40);
      const ang = Math.atan2(vy, vx);
      r.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      r.style.setProperty("--spd", speed.toFixed(3));
      r.style.setProperty("--ang", `${ang.toFixed(3)}rad`);
      if (rw) {
        r.style.setProperty("--w", `${rw.toFixed(0)}px`);
        r.style.setProperty("--h", `${rh.toFixed(0)}px`);
        r.style.setProperty("--rad", getComputedStyle(stick!).borderRadius || "999px");
      } else {
        r.style.removeProperty("--w");
        r.style.removeProperty("--h");
        r.style.removeProperty("--rad");
      }
      d.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("scroll", scroll, { passive: true, capture: true });
    html.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("scroll", scroll, { capture: true });
      html.removeEventListener("pointerleave", leave);
      html.classList.remove("ux-cur");
      release(stick);
      if (spotEl) spotEl.classList.remove("ux-is-near");
    };
  }, [on, skin, magnetic, spot, labels]);

  if (!on) return null;
  return (
    <div ref={root} className="ux-cursor" data-skin={skin} data-on="0" aria-hidden>
      <div ref={ring} className="ux-cur__ring">
        <div className="ux-cur__shape">
          {skin === "a" && (
            <svg className="ux-cur__circle" viewBox="0 0 100 100">
              <defs>
                <path id="ux-cur-arc" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1 -76 0" />
              </defs>
              <text>
                <textPath href="#ux-cur-arc" />
              </text>
            </svg>
          )}
          {skin === "b" && (
            <span className="ux-cur__marquee">
              <span className="ux-cur__track" />
            </span>
          )}
          <span ref={label} className="ux-cur__label" />
          <span className="ux-cur__arrow">→</span>
        </div>
      </div>
      <div ref={dot} className="ux-cur__dot" />
    </div>
  );
}
