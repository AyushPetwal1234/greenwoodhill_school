"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/gsap";

type P = { x: number; y: number; r: number; vx: number; vy: number; a: number; t: number; z: number };

/**
 * Slow drifting gold dust for dark sections. A small 2D canvas that only runs while its section is
 * on screen, reacts gently to scroll (near motes move faster than far ones) and sleeps otherwise.
 */
export default function Dust({ density = 1, className }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const cv = ref.current!;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const small = window.matchMedia("(max-width: 1023px)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
    let w = 0;
    let h = 0;
    let parts: P[] = [];
    let running = false;
    let raf = 0;
    let lastY = window.scrollY;
    let push = 0;

    const seed = () => {
      const area = (w * h) / 10000;
      const n = Math.round(Math.min(small ? 28 : 70, area * 0.38 * density));
      parts = Array.from({ length: n }, () => {
        const z = Math.random();
        return { x: Math.random() * w, y: Math.random() * h, r: 0.5 + z * 1.6, vx: (Math.random() - 0.5) * 0.08, vy: -(0.05 + z * 0.18), a: 0.15 + z * 0.55, t: Math.random() * 6.28, z };
      });
    };
    const size = () => {
      const r = cv.getBoundingClientRect();
      w = r.width;
      h = r.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };
    const frame = () => {
      const y = window.scrollY;
      push += (y - lastY) * 0.06;
      lastY = y;
      push *= 0.9;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.t += 0.012;
        p.x += p.vx + Math.sin(p.t) * 0.08;
        p.y += p.vy - push * (0.3 + p.z);
        if (p.y < -6) p.y = h + 6;
        if (p.y > h + 6) p.y = -6;
        if (p.x < -6) p.x = w + 6;
        if (p.x > w + 6) p.x = -6;
        const alpha = p.a * (0.6 + 0.4 * Math.sin(p.t * 1.7));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#E2C27F";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fill();
        if (p.z > 0.75) {
          ctx.globalAlpha = alpha * 0.18;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 4, 0, 6.283);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (running) return;
      running = true;
      lastY = window.scrollY;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    size();
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { rootMargin: "100px 0px" });
    io.observe(cv);
    const ro = new ResizeObserver(() => size());
    ro.observe(cv);
    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
    };
  }, [density]);

  return <canvas ref={ref} className={`c-dust ${className ?? ""}`} aria-hidden />;
}
