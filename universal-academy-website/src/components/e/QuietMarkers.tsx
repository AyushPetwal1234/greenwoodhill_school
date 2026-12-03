"use client";

import { useEffect } from "react";

const SEL = '[title^="Demo content"], .r2-tag';

/**
 * "To confirm" markers stay honest but quiet: inside any one tile / card / section only the first marker stays
 * visible, the rest are hidden (still in the DOM). Page-level notes are untouched.
 */
export default function QuietMarkers() {
  useEffect(() => {
    let t = 0;
    const run = () => {
      const groups = new Map<Element, Element[]>();
      document.querySelectorAll(SEL).forEach((m) => {
        const g = m.closest(".tile, .k, .ach__c, .feat__c, .card, .panel, .steps > li, .checks > li, .e-footer, section") ?? document.body;
        (groups.get(g) ?? groups.set(g, []).get(g)!).push(m);
      });
      groups.forEach((list) => list.forEach((m, i) => (i === 0 ? m.removeAttribute("data-dup") : m.setAttribute("data-dup", ""))));
    };
    const kick = () => {
      window.clearTimeout(t);
      t = window.setTimeout(run, 250);
    };
    const mo = new MutationObserver(kick);
    mo.observe(document.body, { childList: true, subtree: true });
    run();
    return () => {
      mo.disconnect();
      window.clearTimeout(t);
    };
  }, []);
  return null;
}
