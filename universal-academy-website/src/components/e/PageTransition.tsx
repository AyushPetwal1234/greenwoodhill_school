"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useLenis } from "@/components/shared/SmoothScroll";
import { shieldPolygonPercent } from "./shield";

const PAGES = new Set(["/e", "/e/admissions", "/e/sports", "/e/transport", "/e/disclosure"]);
const POLY = shieldPolygonPercent();

/** Short shield wipe between the five /e pages: the logo's shield grows to cover the screen, the page swaps, it shrinks away. */
export default function PageTransition() {
  const el = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const path = usePathname();
  const lenis = useLenis();
  const pending = useRef<{ from: string } | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !PAGES.has(url.pathname.replace(/\/$/, "") || "/")) return;
      if (url.pathname === location.pathname) return;
      e.preventDefault();
      const w = el.current;
      if (!w) return router.push(url.pathname + url.search + url.hash);
      pending.current = { from: location.pathname };
      gsap.killTweensOf(w);
      gsap.set(w, { display: "block", scale: 0.03, opacity: 1, rotate: -6 });
      gsap.to(w, { scale: 1, rotate: 0, duration: 0.42, ease: "power3.in", onComplete: () => router.push(url.pathname + url.search + url.hash) });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  useEffect(() => {
    const w = el.current;
    if (!pending.current || !w || pending.current.from === path) return;
    pending.current = null;
    lenis?.scrollTo(0, { immediate: true });
    gsap.to(w, { scale: 0.03, rotate: 6, duration: 0.5, delay: 0.08, ease: "power3.out", onComplete: () => void gsap.set(w, { display: "none" }) });
  }, [path, lenis]);

  // safety: never leave the wipe on screen
  useEffect(() => {
    const t = window.setInterval(() => {
      const w = el.current;
      if (w && w.style.display === "block" && !pending.current && !gsap.isTweening(w)) gsap.set(w, { display: "none" });
    }, 2000);
    return () => window.clearInterval(t);
  }, []);

  return <div ref={el} className="e-wipe" style={{ clipPath: POLY, display: "none" }} aria-hidden />;
}
