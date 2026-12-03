"use client";

import { useEffect, useState } from "react";
import { brand } from "@/content/media";
import { isFirstVisit, PRELOADER_SCRIPT } from "./hooks";

const STRIPES = ["#173F30", "#018349", "#9DB7C0", "#F2A65A", "#EEF3EF"];

/**
 * Zlín-style preloader: vertical colour stripes wipe away one by one around the crest.
 * Pure CSS from first paint (no hydration needed, so it never holds the poster back on slow phones), ≤1.4s.
 * First visit per session only (an inline script hides it on repeat visits); hidden for reduced motion.
 */
export default function Preloader() {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    isFirstVisit(); // marks the session as seen
    const t = window.setTimeout(() => setGone(true), 1500);
    return () => window.clearTimeout(t);
  }, []);
  if (gone) return null;
  return (
    <>
      {/* The script sits inside an innerHTML container, as in B's preloader: the HTML parser runs it at first paint,
          but React never renders a <script> element (React 19 warns when a component does). */}
      <div hidden dangerouslySetInnerHTML={{ __html: `<script>${PRELOADER_SCRIPT}</script>` }} />
      <div className="a-preloader" aria-hidden>
        {STRIPES.map((c) => (
          <span key={c} className="a-preloader__stripe" style={{ background: c }} />
        ))}
        <div className="a-preloader__crest">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny crest, must paint before hydration */}
          <img src={brand.crest.src} width={brand.crest.width} height={brand.crest.height} alt="" decoding="async" />
        </div>
      </div>
    </>
  );
}
