"use client";

import { useEffect, useRef } from "react";

/**
 * Background motion for a dark alumni section, after direction A's Ambient: two drifting mists (gold and green)
 * and a slow gold light sweep. CSS transforms only; the animations run only while the section is on screen
 * and never with reduced motion (see .al-amb in alumni.css).
 */
export default function Ambient({ sweep = false }: { sweep?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle("is-on", e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="al-amb" aria-hidden>
      <span className="al-amb__m al-amb__m1" />
      <span className="al-amb__m al-amb__m2" />
      {sweep && <span className="al-amb__sweep" />}
    </div>
  );
}
