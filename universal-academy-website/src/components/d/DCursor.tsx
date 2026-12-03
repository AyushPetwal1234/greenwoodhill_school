"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The cursor for Final 1. The system arrow always stays visible (also over the 3D scenes); a small ring trails it,
 * grows a little over links and buttons, and shows a short word ("Drag", "Play") where one helps.
 * Cards named in `spot` get --mx/--my/--px/--py while hovered, for the soft tilt and light in d.css.
 * Only with a fine pointer and no reduced-motion preference.
 */
const LINK = "a[href], button, select, summary, label[for], [role='button'], [role='slider'], [role='tab']";
const HIDE = "input, textarea, select, [contenteditable='true'], iframe, [data-cursor-hide]";

export default function DCursor({ spot = "", labels = {} }: { spot?: string; labels?: Record<string, string> }) {
  const [on, setOn] = useState(false);
  const ring = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!on) return;
    const r = ring.current!;
    const w = word.current!;
    const pairs = Object.entries(labels);
    let px = -100, py = -100, rx = -100, ry = -100;
    let seen = false;
    let raf = 0;
    let spotEl: HTMLElement | null = null;
    let state = "";

    const set = (s: string, text: string) => {
      if (s !== state) {
        state = s;
        r.dataset.state = s;
      }
      if (w.textContent !== text) w.textContent = text;
    };
    const clearSpot = () => {
      if (!spotEl) return;
      spotEl.classList.remove("ux-is-near");
      for (const v of ["--mx", "--my", "--px", "--py"]) spotEl.style.removeProperty(v);
      spotEl = null;
    };
    const hit = (t: Element | null) => {
      if (!t) return;
      if (t.closest(HIDE)) set("hide", "");
      else {
        const label = pairs.find(([sel]) => t.closest(sel))?.[1] ?? "";
        if (label) set("label", label);
        else if (t.closest(LINK)) set("link", "");
        else set("", "");
      }
      const s = spot ? t.closest<HTMLElement>(spot) : null;
      if (s !== spotEl) {
        clearSpot();
        spotEl = s;
        s?.classList.add("ux-is-near");
      }
      if (spotEl) {
        const b = spotEl.getBoundingClientRect();
        const lx = px - b.left, ly = py - b.top;
        spotEl.style.setProperty("--mx", `${lx.toFixed(1)}px`);
        spotEl.style.setProperty("--my", `${ly.toFixed(1)}px`);
        spotEl.style.setProperty("--px", (lx / b.width - 0.5).toFixed(3));
        spotEl.style.setProperty("--py", (ly / b.height - 0.5).toFixed(3));
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      if (!seen) {
        seen = true;
        rx = px;
        ry = py;
        r.dataset.on = "1";
      }
      hit(e.target as Element);
    };
    const leave = () => {
      seen = false;
      r.dataset.on = "";
      clearSpot();
    };
    const down = () => (r.dataset.down = "1");
    const up = () => (r.dataset.down = "");
    const tick = () => {
      rx += (px - rx) * 0.22;
      ry += (py - ry) * 0.22;
      r.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", leave);
      clearSpot();
    };
  }, [on, spot, labels]);

  if (!on) return null;
  return (
    <div ref={ring} className="d-cur" aria-hidden>
      <span ref={word} className="d-cur__w" />
    </div>
  );
}
