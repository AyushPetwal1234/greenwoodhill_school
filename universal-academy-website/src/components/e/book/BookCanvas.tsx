"use client";

import { useEffect, useRef } from "react";
import BookScene from "./scene";

declare global {
  interface Window {
    __uaBook?: BookScene;
  }
}

type Props = {
  startClosed: boolean;
  video: boolean;
  lite: boolean;
  onSpread: (s: number) => void;
  onTabs: (p: { x: number; y: number; a: number; len: number }[] | null) => void;
  onReady: (s: BookScene) => void;
  onFail: () => void;
};

/** The three.js pop-up book. Mounted lazily (next/dynamic, no SSR) once the page is idle. */
export default function BookCanvas({ startClosed, video, lite, onSpread, onTabs, onReady, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const cb = useRef({ onSpread, onTabs, onReady, onFail });
  useEffect(() => {
    cb.current = { onSpread, onTabs, onReady, onFail };
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    const scene = new BookScene({ host: el, lite, reduced: false, video, startClosed, onSpread: (s) => cb.current.onSpread(s), onTabs: (p) => cb.current.onTabs(p) });
    scene
      .init()
      .then(() => {
        if (dead) return;
        window.__uaBook = scene;
        cb.current.onReady(scene);
      })
      .catch(() => {
        if (!dead) cb.current.onFail();
      });
    const ro = new ResizeObserver(() => scene.resize());
    ro.observe(el);
    let vis = true;
    const sync = () => scene.setActive(vis && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      vis = e.isIntersecting;
      sync();
      if (!vis) scene.video?.pause();
    }, { threshold: 0.02 });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      dead = true;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      if (window.__uaBook === scene) delete window.__uaBook;
      scene.dispose();
    };
  }, [startClosed, video, lite]);

  return <div ref={host} className="hb__gl" />;
}
