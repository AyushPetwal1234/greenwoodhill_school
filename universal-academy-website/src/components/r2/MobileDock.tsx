"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { telHref, waHref } from "@/content/r2/contact";
import { Bus, Chat, Pencil, Phone } from "./icons";
import "./r2.css";

const FIELD = "input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=range]), textarea, select, [contenteditable=true]";

/** Phone-only bottom bar: Call, WhatsApp, Enquire, Bus routes. Hidden from 768px up, while typing, and under dialogs. */
export default function MobileDock({ concept }: { concept: "d" | "e" }) {
  const path = usePathname();
  const [typing, setTyping] = useState(false);
  const [dialog, setDialog] = useState(false);

  useEffect(() => {
    const onIn = (e: FocusEvent) => setTyping(e.target instanceof Element && e.target.matches(FIELD));
    const onOut = () => setTyping(false);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    let raf = 0;
    const scan = () => {
      raf = 0;
      setDialog(!!document.querySelector("dialog[open], [role=dialog][aria-modal=true], [role=dialog]:not([aria-modal=false]):not([hidden])"));
    };
    const mo = new MutationObserver(() => {
      if (!raf) raf = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open", "aria-modal", "hidden"] });
    scan();
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
      mo.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const hidden = typing || dialog;
  const cur = (href: string) => (path?.startsWith(href.split("#")[0]) ? "page" : undefined);
  return (
    <>
      <nav className="r2 r2-dock" aria-label="Quick contact" data-r2="MobileDock" data-hidden={hidden ? "" : undefined}>
        <a href={telHref}><Phone size={22} /><span>Call</span></a>
        {/* WhatsApp number is the school's main mobile until the school confirms a WhatsApp number (to-confirm). */}
        <a href={waHref("Hello, I would like to know about admissions.")} target="_blank" rel="noopener noreferrer"><Chat size={22} /><span>WhatsApp</span></a>
        <a href={`/${concept}/admissions#enquire`} data-primary aria-current={cur(`/${concept}/admissions`)}><Pencil size={22} /><span>Enquire</span></a>
        <a href={`/${concept}/transport`} aria-current={cur(`/${concept}/transport`)}><Bus size={22} /><span>Bus routes</span></a>
      </nav>
      <div className="r2-dock-spacer" aria-hidden />
    </>
  );
}
