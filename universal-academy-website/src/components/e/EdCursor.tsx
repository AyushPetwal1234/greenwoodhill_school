"use client";

import { useEffect, useRef } from "react";

const LINK = "a[href], button, summary, [role='button'], [role='tab'], label[for], select";
const TEXT = "input:not([type='checkbox']):not([type='radio']):not([type='button']):not([type='submit']), textarea, [contenteditable='true']";
/** Pointer coordinates for tilt and sheen. */
const SPOT = ".tile--tilt, .qa__item, .stage, .ach__c, .feat__c, .soc__i a";
/** Buttons that lean a few pixels toward the pointer. */
const MAGNETIC = ".e-btn, .e-burger, .gal2__chips button, .e-social a";
/** The only places that get a word. */
const LABELS: [string, string][] = [
  [".gal2__row", "Drag"],
  [".gp button", "Open"],
  [".rail__track, .stages, .ach, .rew--row", "Drag"],
  [".e-play, .hero__cap button, [data-cursor='Play']", "Play"],
];

/**
 * The cursor: a small dot that sticks to the pointer and a thin ring that trails it. The ring grows softly over links
 * and buttons, and carries one word (Drag, Open, Play) on a few special targets. Dual-contrast (dark ring, white halo)
 * so it reads on paper, green and photographs. Fine pointers only; reduced motion gets the normal cursor.
 */
export default function EdCursor() {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLElement>(null);
  const ring = useRef<HTMLElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!mq.matches) return;
    const host = root.current!.closest<HTMLElement>(".dir-e");
    host?.setAttribute("data-edc", "");
    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;
    let spot: HTMLElement | null = null;
    let mag: HTMLElement | null = null;
    const el = root.current!;

    const clearSpot = () => {
      if (spot) for (const v of ["--mx", "--my", "--px", "--py"]) spot.style.removeProperty(v);
      spot = null;
    };
    const clearMag = () => {
      if (mag) mag.style.translate = "";
      mag = null;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX;
      my = e.clientY;
      el.setAttribute("data-on", "");
      const t = e.target as HTMLElement | null;
      if (!t || !t.closest) return;
      let word = "";
      for (const [sel, w] of LABELS) if (t.closest(sel)) { word = w; break; }
      const tagged = t.closest<HTMLElement>("[data-cursor]")?.dataset.cursor;
      if (tagged) word = tagged;
      let mode = "idle";
      if (t.closest(TEXT)) mode = "text";
      else if (word) mode = "label";
      else if (t.closest(LINK)) mode = "link";
      el.dataset.mode = mode;
      if (label.current && label.current.textContent !== word) label.current.textContent = word;

      const s = t.closest<HTMLElement>(SPOT);
      if (s !== spot) {
        clearSpot();
        spot = s;
      }
      if (s) {
        const r = s.getBoundingClientRect();
        s.style.setProperty("--mx", `${e.clientX - r.left}px`);
        s.style.setProperty("--my", `${e.clientY - r.top}px`);
        s.style.setProperty("--px", String((e.clientX - r.left) / r.width - 0.5));
        s.style.setProperty("--py", String((e.clientY - r.top) / r.height - 0.5));
      }
      const m = t.closest<HTMLElement>(MAGNETIC);
      if (m !== mag) {
        clearMag();
        mag = m;
      }
      if (m) {
        const r = m.getBoundingClientRect();
        m.style.translate = `${((e.clientX - (r.left + r.width / 2)) * 0.18).toFixed(1)}px ${((e.clientY - (r.top + r.height / 2)) * 0.22).toFixed(1)}px`;
      }
    };
    const onLeave = () => {
      el.removeAttribute("data-on");
      clearSpot();
      clearMag();
    };
    const onDown = () => el.setAttribute("data-down", "");
    const onUp = () => el.removeAttribute("data-down");
    const tick = () => {
      rx += (mx - rx) * 0.17;
      ry += (my - ry) * 0.17;
      if (dot.current) dot.current.style.transform = `translate3d(${mx}px,${my}px,0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      clearSpot();
      clearMag();
      host?.removeAttribute("data-edc");
    };
  }, []);

  return (
    <div ref={root} className="edc" aria-hidden>
      <i ref={dot} className="edc__dot" />
      <b ref={ring} className="edc__ring">
        <span ref={label} className="edc__lab" />
      </b>
    </div>
  );
}
