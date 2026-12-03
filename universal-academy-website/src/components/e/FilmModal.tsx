"use client";

import { useEffect, useRef } from "react";
import { video } from "@/content/media";
import { school } from "@/content/school";
import { useLenis } from "@/components/shared/SmoothScroll";
import { IClose } from "./icons";

/** The complete school film, with sound and controls, in a modal. Esc or the close button closes it. */
export default function FilmModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const lenis = useLenis();

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const scrollY = window.scrollY;
    document.documentElement.style.overflow = "hidden";
    lenis?.stop();
    box.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const f = box.current?.querySelectorAll<HTMLElement>("button, video");
        if (!f?.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      lenis?.start();
      window.scrollTo(0, scrollY);
      prev?.focus?.();
    };
  }, [open, onClose, lenis]);

  if (!open) return null;
  return (
    <div ref={box} className="e-film" data-lenis-prevent role="dialog" aria-modal="true" aria-label={`${school.name} campus film`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <button type="button" className="e-film__x" onClick={onClose} aria-label="Close film">
        <IClose size={22} />
      </button>
      <video ref={vid} className="e-film__v" src={video.campus} controls autoPlay playsInline preload="auto" />
    </div>
  );
}
