"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const SEEN = "ua-d-seen";
/**
 * Runs inline, before first paint: first visit in a session gets the full startup (paper preloader, then the hero enters);
 * later loads get a quick 0.4 s entrance; reduced motion gets none. The classes are only a *hidden start state*, and
 * the effect below always clears them, so nothing can stay hidden.
 */
const SCRIPT = `try{var r=document.querySelector('.dir-d');if(r&&!matchMedia('(prefers-reduced-motion: reduce)').matches){if(!sessionStorage.getItem('${SEEN}')){r.classList.add('d-boot','d-pre-on')}else{r.classList.add('d-boot','d-fast')}}}catch(e){}`;

/** Paper preloader with the shield mark and the wordmark, plus the paper wipe between /d pages. */
export default function Boot() {
  const router = useRouter();

  useEffect(() => {
    const root = document.querySelector(".dir-d");
    if (!root) return;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    if (root.classList.contains("d-wipe-in")) {
      // arrived through a page wipe: lift the paper off
      root.classList.add("d-wipe-out");
      at(650, () => root.classList.remove("d-wipe-in", "d-wipe-out"));
    }
    if (root.classList.contains("d-boot")) {
      try {
        sessionStorage.setItem(SEEN, "1");
      } catch {}
      if (root.classList.contains("d-pre-on")) {
        at(450, () => {
          root.classList.add("d-lift");
          root.classList.remove("d-boot");
        });
        at(1250, () => root.classList.remove("d-pre-on", "d-lift"));
      } else {
        at(60, () => root.classList.remove("d-boot"));
        at(900, () => root.classList.remove("d-fast"));
      }
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  // paper wipe between /d pages (same-tab, plain left clicks on internal /d links to another page)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") || "";
      if (!/^\/d(\/|#|\?|$)/.test(href) || href.startsWith("/d/student") || href.startsWith("/d/teacher")) return;
      const url = new URL(href, location.href);
      if (url.pathname.replace(/\/$/, "") === location.pathname.replace(/\/$/, "")) return; // same page: normal scroll
      e.preventDefault();
      const root = document.querySelector(".dir-d");
      root?.classList.add("d-wipe-in");
      window.setTimeout(() => router.push(href), 460);
      // failsafe if the route never swaps
      window.setTimeout(() => root?.classList.remove("d-wipe-in", "d-wipe-out"), 4000);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [router]);

  return (
    <>
      {/* Inside an innerHTML container so React never renders a <script> element (React 19 warns when it does);
          the HTML parser still runs it before first paint. */}
      <div hidden dangerouslySetInnerHTML={{ __html: `<script>${SCRIPT}</script>` }} />
      <div className="d-pre" aria-hidden>
        <div className="d-pre__in">
          {/* the real lock-up artwork; it must paint before hydration */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="d-pre__logo" src="/brand/v2/lockup-horizontal.svg" width={544} height={177} alt="" />
          <p className="d-pre__sub">Dedicated to Excellence</p>
        </div>
      </div>
      <div className="d-wipe" aria-hidden />
    </>
  );
}
