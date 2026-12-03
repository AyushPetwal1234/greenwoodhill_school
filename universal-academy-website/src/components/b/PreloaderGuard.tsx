"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    __bPreRan?: number;
  }
}

/** On client-side navigation the parse-time script never runs; apply the same once-per-session rule here. */
export default function PreloaderGuard() {
  useEffect(() => {
    if (window.__bPreRan) return;
    window.__bPreRan = 1;
    let seen = false;
    try {
      seen = !!sessionStorage.getItem("ua-b-pre");
      sessionStorage.setItem("ua-b-pre", "1");
    } catch {
      seen = true;
    }
    const ready = () => {
      window.__bReady = true;
      window.dispatchEvent(new Event("b:ready"));
    };
    if (seen) {
      try {
        const s = new CSSStyleSheet();
        s.replaceSync(".b-pre{display:none!important}");
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
      } catch {}
      ready();
      return;
    }
    const t = window.setTimeout(ready, 950);
    return () => window.clearTimeout(t);
  }, []);
  return null;
}
